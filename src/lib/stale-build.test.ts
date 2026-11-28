import { describe, expect, it, vi } from "vitest";
import { isChunkLoadError, reloadForNewVersion } from "./stale-build";

function memory() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

const chunkError = Object.assign(new Error("Loading chunk 707 failed."), {
  name: "ChunkLoadError",
});

describe("isChunkLoadError", () => {
  it("spots missing script and style files", () => {
    expect(isChunkLoadError(chunkError)).toBe(true);
    expect(isChunkLoadError(new Error("Loading CSS chunk 12 failed."))).toBe(
      true,
    );
    expect(
      isChunkLoadError(new TypeError("Importing a module script failed.")),
    ).toBe(true);
  });

  it("leaves other errors alone", () => {
    expect(isChunkLoadError(new Error("Folder not found"))).toBe(false);
    expect(isChunkLoadError(undefined)).toBe(false);
  });
});

describe("reloadForNewVersion", () => {
  it("reloads once, then not again right away", () => {
    const storage = memory();
    const reload = vi.fn();
    expect(reloadForNewVersion(chunkError, storage, reload, 1_000_000)).toBe(
      true,
    );
    expect(reloadForNewVersion(chunkError, storage, reload, 1_005_000)).toBe(
      false,
    );
    expect(reload).toHaveBeenCalledTimes(1);
    // A later deploy can reload again.
    expect(reloadForNewVersion(chunkError, storage, reload, 1_100_000)).toBe(
      true,
    );
  });

  it("does not reload for other errors", () => {
    const reload = vi.fn();
    expect(reloadForNewVersion(new Error("x"), memory(), reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
