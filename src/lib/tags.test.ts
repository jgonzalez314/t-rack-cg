import { describe, expect, it } from "vitest";
import { allTags, hasTag, MAX_TAGS, normalizeTags, TagError } from "./tags";

describe("normalizeTags", () => {
  it("trims, squeezes spaces, drops blanks and repeats ignoring case", () => {
    expect(
      normalizeTags(["  For   trade ", "", "  ", "Vintage", "vintage", "x"]),
    ).toEqual(["For trade", "Vintage", "x"]);
  });

  it("treats missing tags as none", () => {
    expect(normalizeTags(undefined)).toEqual([]);
    expect(normalizeTags(null)).toEqual([]);
  });

  it("refuses anything that is not a short list of short text", () => {
    for (const bad of [
      "Vintage",
      { 0: "a" },
      [1],
      [null],
      ["x".repeat(31)],
      ["a\u0007b"],
      Array.from({ length: MAX_TAGS + 1 }, (_, i) => `t${i}`),
    ]) {
      expect(() => normalizeTags(bad)).toThrow(TagError);
    }
    expect(normalizeTags(["x".repeat(30)])).toHaveLength(1);
    expect(
      normalizeTags(Array.from({ length: MAX_TAGS }, (_, i) => `t${i}`)),
    ).toHaveLength(MAX_TAGS);
  });
});

describe("allTags", () => {
  it("lists each tag once, A to Z, in its most used spelling", () => {
    expect(
      allTags([
        { tags: ["vintage", "Binder 2"] },
        { tags: ["Vintage"] },
        { tags: ["Vintage", "binder 2", "binder 2"] },
        {},
        { tags: null },
      ]),
    ).toEqual(["binder 2", "Vintage"]);
  });

  it("matches tags ignoring case", () => {
    expect(hasTag({ tags: ["For trade"] }, "for TRADE")).toBe(true);
    expect(hasTag({}, "x")).toBe(false);
  });
});
