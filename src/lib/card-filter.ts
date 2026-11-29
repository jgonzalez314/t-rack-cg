// Filters for the cards in a folder: by tag, graded vs raw, grading company,
// slab grade and raw condition. Within one group any choice matches (PSA or
// BGS); across groups every group must match (PSA and grade 10).

import {
  CONDITIONS,
  GRADING_COMPANIES,
  type Card,
  type CardType,
  type Condition,
  type GradingCompany,
} from "@/lib/data/types";
import { hasTag, tagKey } from "@/lib/tags";

export interface CardFilters {
  /** "all" shows both raw cards and slabs. */
  kind: "all" | CardType;
  tags: string[];
  companies: GradingCompany[];
  grades: number[];
  conditions: Condition[];
}

export const NO_FILTERS: CardFilters = {
  kind: "all",
  tags: [],
  companies: [],
  grades: [],
  conditions: [],
};

/** How many filter choices are on, for the Filter button's badge. */
export function countFilters(f: CardFilters): number {
  return (
    (f.kind === "all" ? 0 : 1) +
    f.tags.length +
    f.companies.length +
    f.grades.length +
    f.conditions.length
  );
}

export const hasFilters = (f: CardFilters) => countFilters(f) > 0;

export function cardPassesFilters(card: Card, f: CardFilters): boolean {
  if (f.kind !== "all" && card.type !== f.kind) return false;
  if (f.tags.length && !f.tags.some((t) => hasTag(card, t))) return false;
  if (
    f.companies.length &&
    !(card.grading_company && f.companies.includes(card.grading_company))
  )
    return false;
  if (
    f.grades.length &&
    !(card.grade !== null && f.grades.includes(card.grade))
  )
    return false;
  if (
    f.conditions.length &&
    !(card.condition && f.conditions.includes(card.condition))
  )
    return false;
  return true;
}

/**
 * Switching between graded and raw drops the choices that can no longer
 * match anything: raw cards have no company or grade, slabs no condition.
 */
export function setKind(
  f: CardFilters,
  kind: CardFilters["kind"],
): CardFilters {
  return {
    ...f,
    kind,
    companies: kind === "raw" ? [] : f.companies,
    grades: kind === "raw" ? [] : f.grades,
    conditions: kind === "slab" ? [] : f.conditions,
  };
}

/** Adds the value if it is missing, or removes it. Tags ignore case. */
export function toggle<T>(list: T[], value: T): T[] {
  const same = (a: T) =>
    typeof a === "string" && typeof value === "string"
      ? tagKey(a) === tagKey(value)
      : a === value;
  return list.some(same) ? list.filter((a) => !same(a)) : [...list, value];
}

/** The slab grades found in these cards, highest first. */
export function gradesIn(cards: Card[]): number[] {
  const grades = new Set<number>();
  for (const c of cards) if (c.grade !== null) grades.add(c.grade);
  return [...grades].sort((a, b) => b - a);
}

/** What the cards in a folder have, so the filter only offers real choices. */
export interface FilterOptions {
  tags: string[];
  companies: GradingCompany[];
  grades: number[];
  conditions: Condition[];
  hasRaw: boolean;
  hasSlabs: boolean;
}

export function filterOptions(cards: Card[], tags: string[]): FilterOptions {
  return {
    tags,
    companies: GRADING_COMPANIES.filter((co) =>
      cards.some((c) => c.grading_company === co),
    ),
    grades: gradesIn(cards),
    conditions: CONDITIONS.filter((co) =>
      cards.some((c) => c.condition === co),
    ),
    hasRaw: cards.some((c) => c.type === "raw"),
    hasSlabs: cards.some((c) => c.type === "slab"),
  };
}

/**
 * Drops choices that no card in the folder has any more (a tag removed from
 * its last card, say), so a filter nobody can see never hides cards.
 */
export function pruneFilters(f: CardFilters, o: FilterOptions): CardFilters {
  const next: CardFilters = {
    kind:
      (f.kind === "raw" && !o.hasRaw) || (f.kind === "slab" && !o.hasSlabs)
        ? "all"
        : f.kind,
    tags: f.tags.filter((t) => o.tags.some((a) => tagKey(a) === tagKey(t))),
    companies: f.companies.filter((c) => o.companies.includes(c)),
    grades: f.grades.filter((g) => o.grades.includes(g)),
    conditions: f.conditions.filter((c) => o.conditions.includes(c)),
  };
  return countFilters(next) === countFilters(f) && next.kind === f.kind
    ? f
    : next;
}
