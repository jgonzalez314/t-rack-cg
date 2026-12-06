import { NextResponse, type NextRequest } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { dataBackend, isLocalMode, supabaseUrl } from "@/lib/config";
import { documentClient } from "@/lib/dynamo/client";
import { dynamoTable } from "@/lib/dynamo/table";
import { bearerToken, corsHeaders } from "@/lib/native-cors";
import { isSameOrigin } from "@/lib/same-origin";
import { getRequestUser } from "@/lib/supabase/request-user";

// DELETE /api/account
// Deletes the signed-in user's account and everything saved with it. Apple
// requires this in any app where people can make an account.
//
// Needs SUPABASE_SERVICE_ROLE_KEY (server only: never prefix it with
// NEXT_PUBLIC_), because only an admin key can delete a Supabase user. With
// the Supabase database, the user's rows go with the account (the tables
// cascade on delete). With DynamoDB, the user's items are deleted first.

export function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(request.headers),
  });
}

export async function DELETE(request: NextRequest) {
  const res = await handle(request);
  for (const [k, v] of Object.entries(corsHeaders(request.headers)))
    res.headers.set(k, v);
  return res;
}

const refuse = (status: number, message: string) =>
  NextResponse.json({ ok: false, message }, { status });

async function handle(request: NextRequest) {
  if (isLocalMode) return refuse(404, "There are no accounts in local mode");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey)
    return refuse(500, "Deleting accounts is not set up on the server yet");
  if (!bearerToken(request.headers) && !isSameOrigin(request.headers))
    return refuse(403, "Cross-site request refused");

  const user = await getRequestUser(request.headers);
  if (!user) return refuse(401, "Sign in to delete your account");

  try {
    if (dataBackend === "dynamodb") {
      const tableName = process.env.DYNAMODB_TABLE;
      if (!tableName) return refuse(500, "DYNAMODB_TABLE is not set");
      const table = dynamoTable(documentClient(), tableName, user.id);
      const items = await table.all();
      await table.deleteMany(items.map((i) => i.sk));
    }
    const admin = createSupabaseClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;
  } catch (e) {
    console.error("account delete failed", e);
    return refuse(503, "Couldn't delete your account, try again");
  }
  return NextResponse.json({ ok: true });
}
