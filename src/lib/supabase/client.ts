import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";
import { isNativeApp, supabaseAnonKey, supabaseUrl } from "@/lib/config";

let nativeClient: ReturnType<typeof createSupabaseClient> | null = null;

export function createClient() {
  // In the iPhone app there is no server to read cookies, so the session is
  // kept in the app's local storage and sent to the server as a token.
  if (isNativeApp) {
    nativeClient ??= createSupabaseClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
    return nativeClient;
  }
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
