// Defense in depth against cross-site requests (CSRF) on routes that change
// data. The Supabase session cookie is SameSite=Lax, so browsers already leave
// it off cross-site POSTs; this also refuses them outright.
//
// Browsers send an Origin header on every POST. A request with no Origin did
// not come from a web page (curl, a test), so it can't ride on a visitor's
// cookie and is let through.

/** True when the request has no Origin, or its Origin is this site. */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return true;
  // Behind a proxy (Vercel, a load balancer) the public host is in
  // X-Forwarded-Host; otherwise it is the Host header.
  const host =
    headers.get("x-forwarded-host")?.split(",")[0].trim() ||
    headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    // "null" (a sandboxed frame or file://) or junk.
    return false;
  }
}
