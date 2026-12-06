import { describe, expect, it } from "vitest";
import { toBase64 } from "./native";

describe("toBase64", () => {
  it("matches Node's encoding, also past one chunk", () => {
    const bytes = new Uint8Array(70_000).map((_, i) => (i * 31) % 256);
    expect(toBase64(bytes)).toBe(Buffer.from(bytes).toString("base64"));
    expect(toBase64(new Uint8Array())).toBe("");
  });
});
