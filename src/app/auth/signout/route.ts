import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSameOrigin } from "@/lib/same-origin";

export async function POST(request: NextRequest) {
  // Another site can't sign people out.
  if (!isSameOrigin(request.headers))
    return new NextResponse("Cross-site request refused", { status: 403 });
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
