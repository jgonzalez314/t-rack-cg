// Lets the iPhone app call this server's API.
//
// The app's pages are served from inside the app at capacitor://localhost,
// so its requests to /api/... are cross-origin. They carry the Supabase
// session as a bearer token, never a cookie, so no other site can make them
// on a visitor's behalf: a page would need the token itself.

/** Where the Capacitor iPhone app's pages come from. */
export const NATIVE_ORIGINS = ["capacitor://localhost"];

/** The CORS headers for a request from the app, or none for anything else. */
export function corsHeaders(headers: Headers): Record<string, string> {
  const origin = headers.get("origin");
  if (!origin || !NATIVE_ORIGINS.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

/** The token from an "Authorization: Bearer ..." header, if there is one. */
export function bearerToken(headers: Headers): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(headers.get("authorization") ?? "");
  return match ? match[1] : null;
}
