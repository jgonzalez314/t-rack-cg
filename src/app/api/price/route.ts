import { NextResponse, type NextRequest } from "next/server";
import { isLocalMode } from "@/lib/config";
import { allowLookup } from "@/lib/pricing/rate-limit";
import { getRequestUser } from "@/lib/supabase/request-user";
import { corsHeaders } from "@/lib/native-cors";
import {
  POKEMON_TCG_API,
  buildQuery,
  toMatches,
  type PriceLookup,
} from "@/lib/pricing/tcgplayer";

const MAX_NAME = 100;
const MAX_NUMBER = 30;

// GET /api/price?name=Charizard&number=4/102
// Looks up TCGplayer prices for a raw card through the Pokemon TCG API.
// POKEMONTCG_API_KEY is optional: without it the API allows about 1,000
// lookups a day, with a free key 20,000.
export function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(request.headers),
  });
}

export async function GET(request: NextRequest) {
  const res = await handle(request);
  // Lets the iPhone app read the answer.
  for (const [k, v] of Object.entries(corsHeaders(request.headers)))
    res.headers.set(k, v);
  return res;
}

async function handle(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name")?.trim() ?? "";
  const number = request.nextUrl.searchParams.get("number")?.trim() ?? "";
  if (!name)
    return NextResponse.json(
      { error: "Card name is required" },
      { status: 400 },
    );
  if (name.length > MAX_NAME || number.length > MAX_NUMBER) {
    return NextResponse.json(
      { error: "Card name or number is too long" },
      { status: 400 },
    );
  }

  // Count lookups per signed-in user. The X-Forwarded-For header can be set
  // to anything by the caller, so keying on it alone let one person get
  // around the limit by changing it on every request. Only local mode, which
  // has no sign-in, falls back to it.
  let client: string;
  if (isLocalMode) {
    client =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  } else {
    const user = await getRequestUser(request.headers);
    if (!user)
      return NextResponse.json(
        { error: "Sign in to look up prices" },
        { status: 401 },
      );
    client = `user:${user.id}`;
  }
  if (!allowLookup(client)) {
    return NextResponse.json(
      { error: "Too many price lookups, try again in a few minutes" },
      { status: 429 },
    );
  }

  const url = new URL(POKEMON_TCG_API);
  url.searchParams.set("q", buildQuery(name, number));
  url.searchParams.set("select", "id,name,number,set,tcgplayer");
  url.searchParams.set("pageSize", "20");

  const headers: Record<string, string> = { Accept: "application/json" };
  const key = process.env.POKEMONTCG_API_KEY;
  if (key) headers["X-Api-Key"] = key;

  try {
    const res = await fetch(url, {
      headers,
      // Prices change about once a day, so reuse an answer for 6 hours.
      next: { revalidate: 60 * 60 * 6 },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      const message =
        res.status === 429
          ? "Too many price lookups today, try again later"
          : "Price lookup failed";
      return NextResponse.json({ error: message }, { status: 502 });
    }
    const body = (await res.json()) as {
      data?: Parameters<typeof toMatches>[0];
    };
    const result: PriceLookup = {
      matches: toMatches(body.data ?? [], number).slice(0, 10),
    };
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Price lookup failed" }, { status: 502 });
  }
}
