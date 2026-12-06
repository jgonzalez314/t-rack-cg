// Small iPhone app touches. Each one does nothing on the website.

import { isNativeApp } from "@/lib/config";

/** A light tap from the phone, for actions like swiping a card away. */
export function tapFeedback(kind: "light" | "medium" = "light") {
  if (!isNativeApp) return;
  import("@capacitor/haptics")
    .then(({ Haptics, ImpactStyle }) =>
      Haptics.impact({
        style: kind === "medium" ? ImpactStyle.Medium : ImpactStyle.Light,
      }),
    )
    .catch(() => {});
}

/**
 * Opens the iPhone Share sheet for a file (Save to Files, AirDrop, Mail and
 * so on). The file is written to the app's cache folder first, because the
 * Share sheet takes a file, not bytes.
 */
export async function shareFile(name: string, bytes: Uint8Array) {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"),
    import("@capacitor/share"),
  ]);
  const { uri } = await Filesystem.writeFile({
    path: name,
    data: toBase64(bytes),
    directory: Directory.Cache,
  });
  try {
    await Share.share({ title: name, files: [uri] });
  } catch (e) {
    // Closing the Share sheet without picking anything is not an error.
    if (!/cancel/i.test(e instanceof Error ? e.message : String(e))) throw e;
  }
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK)
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}
