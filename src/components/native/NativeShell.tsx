"use client";

import { useEffect } from "react";
import { isNativeApp } from "@/lib/config";

/**
 * iPhone app setup once the page is ready: the status bar text follows light
 * and dark mode, and the splash screen goes away once there is something to
 * show (instead of after a fixed delay).
 */
export function NativeShell() {
  useEffect(() => {
    if (!isNativeApp) return;
    let media: MediaQueryList | undefined;
    let onChange: (() => void) | undefined;
    (async () => {
      const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([
        import("@capacitor/status-bar"),
        import("@capacitor/splash-screen"),
      ]);
      media = window.matchMedia("(prefers-color-scheme: dark)");
      onChange = () =>
        StatusBar.setStyle({
          style: media?.matches ? Style.Dark : Style.Light,
        }).catch(() => {});
      onChange();
      media.addEventListener("change", onChange);
      await SplashScreen.hide().catch(() => {});
    })();
    return () => {
      if (media && onChange) media.removeEventListener("change", onChange);
    };
  }, []);
  return null;
}
