"use client";

// How the cards in a folder are ordered. "custom" is the saved order from
// press-and-hold dragging; the others sort on the fly and leave it untouched.
// The choice is remembered per folder in this browser.

import { useSyncExternalStore } from "react";
import type { CardSummary } from "@/lib/data/types";

export const CARD_SORTS = [
  { id: "custom", label: "Custom order" },
  { id: "newest", label: "Date added: newest" },
  { id: "oldest", label: "Date added: oldest" },
  { id: "value-desc", label: "Value: high to low" },
  { id: "value-asc", label: "Value: low to high" },
  { id: "name-asc", label: "Name: A to Z" },
  { id: "name-desc", label: "Name: Z to A" },
] as const;
export type CardSort = (typeof CARD_SORTS)[number]["id"];

const IDS = new Set<string>(CARD_SORTS.map((s) => s.id));
export const isCardSort = (v: unknown): v is CardSort =>
  typeof v === "string" && IDS.has(v);

const byName = (a: CardSummary, b: CardSummary) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) ||
  a.card_number.localeCompare(b.card_number, undefined, { numeric: true });

/**
 * The cards in the chosen order. `cards` must come in the custom order.
 * `value` gives a card's value, or null when it has none; cards with no
 * value go last both ways. Ties keep the custom order.
 */
export function sortCards(
  cards: CardSummary[],
  sort: CardSort,
  value: (card: CardSummary) => number | null = () => null,
): CardSummary[] {
  if (sort === "custom") return cards;
  const list = [...cards];
  switch (sort) {
    case "newest":
      return list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case "oldest":
      return list.sort((a, b) => a.created_at.localeCompare(b.created_at));
    case "name-asc":
      return list.sort(byName);
    case "name-desc":
      return list.sort((a, b) => byName(b, a));
    case "value-desc":
    case "value-asc": {
      const dir = sort === "value-desc" ? -1 : 1;
      const values = new Map(list.map((c) => [c.id, value(c)]));
      return list.sort((a, b) => {
        const av = values.get(a.id) ?? null;
        const bv = values.get(b.id) ?? null;
        if (av === null || bv === null)
          return av === bv ? 0 : av === null ? 1 : -1;
        return (av - bv) * dir;
      });
    }
  }
}

// ---- remembered choice, per folder, in this browser ------------------------

export const CARD_SORT_KEY = "t-rack-cg-card-sort";
const listeners = new Set<() => void>();
let cached: { raw: string | null; value: Record<string, CardSort> } | null =
  null;

export function parseCardSorts(raw: string | null): Record<string, CardSort> {
  try {
    const v = JSON.parse(raw ?? "{}") as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(
      Object.entries(v).filter(([, s]) => isCardSort(s)),
    ) as Record<string, CardSort>;
  } catch {
    return {};
  }
}

function read(): Record<string, CardSort> {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CARD_SORT_KEY);
  } catch {
    // Storage blocked: every folder shows its custom order.
  }
  if (!cached || cached.raw !== raw)
    cached = { raw, value: parseCardSorts(raw) };
  return cached.value;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CARD_SORT_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const NONE: Record<string, CardSort> = {};

export function setCardSort(folderId: string, sort: CardSort) {
  const next = { ...read() };
  if (sort === "custom") delete next[folderId];
  else next[folderId] = sort;
  try {
    window.localStorage.setItem(CARD_SORT_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the choice lasts only until the page is left.
    cached = { raw: cached?.raw ?? null, value: next };
  }
  listeners.forEach((l) => l());
}

/** The sort chosen for a folder on this device ("custom" if none). */
export function useCardSort(folderId: string): CardSort {
  const all = useSyncExternalStore(subscribe, read, () => NONE);
  return all[folderId] ?? "custom";
}
