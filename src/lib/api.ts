// Calls to this app's own server (/api/...).
//
// On the website the server is the same site and the Supabase session cookie
// goes along by itself. In the iPhone app the pages come from inside the app,
// so requests go to the hosted server (NEXT_PUBLIC_API_BASE) and carry the
// session as a bearer token instead of a cookie.

import { apiBase, isLocalMode, isNativeApp } from "@/lib/config";
import { createClient } from "@/lib/supabase/client";

export function apiUrl(path: string) {
  return `${apiBase}${path}`;
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (isNativeApp && !isLocalMode) {
    const { data } = await createClient().auth.getSession();
    const token = data.session?.access_token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(apiUrl(path), {
    ...init,
    headers,
    credentials: isNativeApp ? "omit" : "same-origin",
  });
}
