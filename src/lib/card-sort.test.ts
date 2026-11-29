import { describe, expect, it } from "vitest";
import { parseCardSorts, sortCards } from "./card-sort";
import type { CardSummary } from "./data/types";

const card = (id: string, name: string, created_at: string) =>
  ({ id, name, card_number: "1", created_at }) as CardSummary;

const cards = [
  card("a", "pikachu", "2026-03-01T00:00:00Z"),
  card("b", "Charizard", "2026-01-01T00:00:00Z"),
  card("c", "Mew", "2026-02-01T00:00:00Z"),
];
const ids = (list: CardSummary[]) => list.map((c) => c.id);

describe("sortCards", () => {
  it("keeps the custom order", () => {
    expect(ids(sortCards(cards, "custom"))).toEqual(["a", "b", "c"]);
  });

  it("sorts by date added", () => {
    expect(ids(sortCards(cards, "newest"))).toEqual(["a", "c", "b"]);
    expect(ids(sortCards(cards, "oldest"))).toEqual(["b", "c", "a"]);
  });

  it("sorts by name, ignoring case", () => {
    expect(ids(sortCards(cards, "name-asc"))).toEqual(["b", "c", "a"]);
    expect(ids(sortCards(cards, "name-desc"))).toEqual(["a", "c", "b"]);
  });

  it("sorts by value, with cards that have none last", () => {
    const value = (c: CardSummary) => ({ a: 5, b: null, c: 20 })[c.id] ?? null;
    expect(ids(sortCards(cards, "value-desc", value))).toEqual(["c", "a", "b"]);
    expect(ids(sortCards(cards, "value-asc", value))).toEqual(["a", "c", "b"]);
  });

  it("does not change the list it was given", () => {
    sortCards(cards, "name-asc");
    expect(ids(cards)).toEqual(["a", "b", "c"]);
  });
});

describe("parseCardSorts", () => {
  it("keeps only known sorts", () => {
    expect(parseCardSorts(null)).toEqual({});
    expect(parseCardSorts("nope")).toEqual({});
    expect(parseCardSorts('{"f1":"newest","f2":"bogus"}')).toEqual({
      f1: "newest",
    });
  });
});
