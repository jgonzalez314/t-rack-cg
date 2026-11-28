// After a new version is deployed, a page that was loaded earlier (an open
// tab, or a copy the browser kept) still asks for the old version's script
// files. The deploy removed them, so loading the next screen fails. Loading
// the page again gets the new version, so that is what these errors do.

const KEY = "t-rack-cg:stale-build-reload";
/** A second failure this soon after reloading is a real error, not a stale page. */
const WINDOW_MS = 30_000;

/** True for the errors a missing script or style file causes. */
export function isChunkLoadError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "ChunkLoadError") return true;
  return (
    typeof message === "string" &&
    /Loading (CSS )?chunk [\w-]+ failed|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
      message,
    )
  );
}

type SessionLike = Pick<Storage, "getItem" | "setItem">;

/**
 * Reloads the page once for a missing-file error. Returns true when it
 * reloaded, false when the error is something else or a reload was already
 * tried just now (so a real failure can't loop forever).
 */
export function reloadForNewVersion(
  error: unknown,
  storage: SessionLike | undefined = safeSession(),
  reload: () => void = () => window.location.reload(),
  now: number = Date.now(),
): boolean {
  if (!isChunkLoadError(error)) return false;
  try {
    const last = Number(storage?.getItem(KEY) ?? 0);
    if (now - last < WINDOW_MS) return false;
    storage?.setItem(KEY, String(now));
  } catch {
    // Storage blocked: reload anyway; the browser's own limits stop a loop.
  }
  reload();
  return true;
}

function safeSession(): SessionLike | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.sessionStorage;
  } catch {
    return undefined;
  }
}
