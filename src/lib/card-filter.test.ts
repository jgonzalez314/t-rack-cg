import { describe, expect, it } from "vitest";
import {
  cardPassesFilters,
  countFilters,
  filterOptions,
  NO_FILTERS,
  pruneFilters,
  setKind,
  toggle,
  type CardFilters,
} from "./card-filter";
import type { Card } from "@/lib/data/types";

const base = {
  folder_id: "f",
  card_number: "1",
  game: "Pokemon",
  language: "English",
  created_at: "",
  updated_at: "",
};
const rawCard = (id: string, condition: Card["condition"], tags?: string[]) =>
  ({
    ...base,
    id,
    name: id,
    type: "raw",
    condition,
    grading_company: null,
    grade: null,
    cert_number: null,
    tags,
  }) as Card;
const slabCard = (
  id: string,
  grading_company: Card["grading_company"],
  grade: number,
  tags?: string[],
) =>
  ({
    ...base,
    id,
    name: id,
    type: "slab",
    condition: null,
    grading_company,
    grade,
    cert_number: id,
    tags,
  }) as Card;

const cards = [
  rawCard("nm", "NM", ["Vintage"]),
  rawCard("lp", "LP", ["For trade"]),
  rawCard("old", "NM"), // saved before tags existed
  slabCard("psa10", "PSA", 10, ["vintage", "For trade"]),
  slabCard("psa9", "PSA", 9),
  slabCard("bgs95", "BGS", 9.5, ["Vintage"]),
];
const ids = (f: Partial<CardFilters>) =>
  cards
    .filter((c) => cardPassesFilters(c, { ...NO_FILTERS, ...f }))
    .map((c) => c.id);

describe("cardPassesFilters", () => {
  it("shows everything with no filters", () => {
    expect(ids({})).toHaveLength(cards.length);
    expect(countFilters(NO_FILTERS)).toBe(0);
  });

  it("filters graded vs raw", () => {
    expect(ids({ kind: "raw" })).toEqual(["nm", "lp", "old"]);
    expect(ids({ kind: "slab" })).toEqual(["psa10", "psa9", "bgs95"]);
  });

  it("matches any chosen tag, ignoring case", () => {
    expect(ids({ tags: ["VINTAGE"] })).toEqual(["nm", "psa10", "bgs95"]);
    expect(ids({ tags: ["Vintage", "For trade"] })).toEqual([
      "nm",
      "lp",
      "psa10",
      "bgs95",
    ]);
  });

  it("filters by company, grade and condition, and combines groups", () => {
    expect(ids({ companies: ["PSA"] })).toEqual(["psa10", "psa9"]);
    expect(ids({ grades: [10, 9.5] })).toEqual(["psa10", "bgs95"]);
    expect(ids({ companies: ["PSA"], grades: [9.5] })).toEqual([]);
    expect(ids({ conditions: ["NM"] })).toEqual(["nm", "old"]);
    expect(ids({ conditions: ["NM"], tags: ["Vintage"] })).toEqual(["nm"]);
    expect(
      countFilters({
        ...NO_FILTERS,
        kind: "slab",
        companies: ["PSA"],
        grades: [10],
      }),
    ).toBe(3);
  });
});

describe("filter helpers", () => {
  it("drops choices that can't match after switching graded/raw", () => {
    const f = {
      ...NO_FILTERS,
      companies: ["PSA" as const],
      grades: [10],
      conditions: ["NM" as const],
    };
    expect(setKind(f, "raw")).toEqual({
      ...NO_FILTERS,
      kind: "raw",
      conditions: ["NM"],
    });
    expect(setKind(f, "slab")).toEqual({
      ...NO_FILTERS,
      kind: "slab",
      companies: ["PSA"],
      grades: [10],
    });
  });

  it("toggles values, tags ignoring case", () => {
    expect(toggle(["Vintage"], "vintage")).toEqual([]);
    expect(toggle([10], 9)).toEqual([10, 9]);
  });

  it("offers only what the folder has", () => {
    const o = filterOptions(cards, ["For trade", "Vintage"]);
    expect(o.companies).toEqual(["PSA", "BGS"]);
    expect(o.grades).toEqual([10, 9.5, 9]);
    expect(o.conditions).toEqual(["NM", "LP"]);
    expect(o.hasRaw && o.hasSlabs).toBe(true);
  });

  it("forgets choices no card has any more", () => {
    const o = filterOptions(cards.slice(0, 3), ["Vintage"]);
    const f: CardFilters = {
      kind: "slab",
      tags: ["vintage", "Gone"],
      companies: ["PSA"],
      grades: [10],
      conditions: ["LP"],
    };
    expect(pruneFilters(f, o)).toEqual({
      ...NO_FILTERS,
      tags: ["vintage"],
      conditions: ["LP"],
    });
    const same = { ...NO_FILTERS, tags: ["Vintage"] };
    expect(pruneFilters(same, o)).toBe(same);
  });
});
