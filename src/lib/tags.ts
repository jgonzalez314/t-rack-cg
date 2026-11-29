// Free-form tags on cards, like "Vintage", "For trade" or "Binder 2".
//
// The same rules run on the device (LocalStore), in the DynamoDB store on the
// server and, as a check constraint, in Postgres
// (supabase/migrations/20261129000000_card_tags.sql):
//   - a tag is 1 to MAX_TAG_LENGTH characters once spaces are trimmed, with
//     runs of spaces squeezed to one and no control characters
//   - a card has at most MAX_TAGS tags
//   - the same tag (ignoring case) is kept only once, first spelling wins

export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 30;

export class TagError extends Error {}

// Control characters (including newlines and tabs, which the squeeze below
// turns into spaces first) are not allowed in a tag.
const CONTROL = /[\u0000-\u001f\u007f]/;

/** One tag tidied up: trimmed, inner spaces squeezed. "" if nothing is left. */
export function cleanTag(tag: string): string {
  return tag.replace(/\s+/g, " ").trim();
}

export const tagKey = (tag: string) => cleanTag(tag).toLowerCase();

/**
 * Checks and tidies a card's tags. Missing tags (data saved before tags
 * existed) mean none. Throws a TagError saying what is wrong otherwise.
 */
export function normalizeTags(input: unknown): string[] {
  if (input === null || input === undefined) return [];
  if (!Array.isArray(input)) throw new TagError("Tags must be a list");
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (typeof raw !== "string") throw new TagError("Each tag must be text");
    const tag = cleanTag(raw);
    if (!tag) continue;
    if (CONTROL.test(tag))
      throw new TagError("Tags can't have hidden characters");
    if (tag.length > MAX_TAG_LENGTH)
      throw new TagError(`Tags can be at most ${MAX_TAG_LENGTH} characters`);
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  if (out.length > MAX_TAGS)
    throw new TagError(`A card can have at most ${MAX_TAGS} tags`);
  return out;
}

/**
 * Every tag used on these cards, once each (ignoring case), A to Z, for
 * suggestions and the tag filter. The most used spelling wins.
 */
export function allTags(cards: { tags?: string[] | null }[]): string[] {
  const spellings = new Map<string, Map<string, number>>();
  for (const card of cards) {
    for (const tag of card.tags ?? []) {
      const key = tagKey(tag);
      if (!key) continue;
      const counts = spellings.get(key) ?? new Map<string, number>();
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
      spellings.set(key, counts);
    }
  }
  return [...spellings.values()]
    .map((counts) => [...counts].sort((a, b) => b[1] - a[1])[0][0])
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

/** Whether a card has this tag, ignoring case. */
export const hasTag = (card: { tags?: string[] | null }, tag: string) =>
  (card.tags ?? []).some((t) => tagKey(t) === tagKey(tag));
