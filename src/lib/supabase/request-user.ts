import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "@/lib/config";
import { bearerToken } from "@/lib/native-cors";
import { createClient } from "./server";

/**
 * The signed-in user behind an API request: from the bearer token the iPhone
 * app sends, or else from the website's session cookie. Supabase checks the
 * token either way, so it can't be made up.
 */
export async function getRequestUser(headers: Headers): Promise<User | null> {
  const token = bearerToken(headers);
  if (token) {
    const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await supabase.auth.getUser(token);
    return data.user ?? null;
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
