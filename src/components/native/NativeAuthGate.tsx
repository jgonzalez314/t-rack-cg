"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isLocalMode, isNativeApp } from "@/lib/config";
import { createClient } from "@/lib/supabase/client";

const PUBLIC_PATHS = ["/login", "/privacy"];

/**
 * In the iPhone app there is no server to send signed-out people to the
 * sign-in screen (the website's middleware does that), so this does it on
 * the phone. On the website, and in local mode, it shows the page as is.
 */
export function NativeAuthGate({ children }: { children: React.ReactNode }) {
  if (!isNativeApp || isLocalMode) return <>{children}</>;
  return <Gate>{children}</Gate>;
}

function Gate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = createClient();
    // getSession reads the saved session, so this works offline too.
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setSignedIn(!!session),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  const isPublic = PUBLIC_PATHS.some((p) => path.startsWith(p));
  const isLogin = path.startsWith("/login");

  useEffect(() => {
    if (signedIn === false && !isPublic) router.replace("/login");
    if (signedIn === true && isLogin) router.replace("/");
  }, [signedIn, isPublic, isLogin, router]);

  // Show nothing until the saved session has been read, so a signed-out
  // person never sees their old screen and a signed-in one never sees
  // the sign-in form flash by.
  if (isLogin) return signedIn === false ? <>{children}</> : null;
  if (isPublic || signedIn) return <>{children}</>;
  return null;
}
