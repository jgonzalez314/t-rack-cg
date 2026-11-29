"use client";

import { useId, useState } from "react";
import { cleanTag, MAX_TAG_LENGTH, MAX_TAGS, tagKey } from "@/lib/tags";
import { inputClass } from "./ui";

/**
 * Tags being added to or removed from a card. Typing a tag and pressing
 * Enter (or a comma) adds it; tags already used on other cards show as
 * suggestions to tap. Anything typed but not added yet is added on save by
 * the form, through `pendingTags`.
 */
export function TagInput({
  tags,
  onChange,
  suggestions,
  draft,
  onDraftChange,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  /** Tags used elsewhere, offered for reuse. */
  suggestions: string[];
  draft: string;
  onDraftChange: (text: string) => void;
}) {
  const inputId = useId();
  const [note, setNote] = useState<string | null>(null);
  const has = (t: string) => tags.some((x) => tagKey(x) === tagKey(t));
  const full = tags.length >= MAX_TAGS;

  function add(raw: string) {
    const tag = cleanTag(raw);
    if (!tag) return;
    if (tag.length > MAX_TAG_LENGTH) {
      setNote(`Tags can be at most ${MAX_TAG_LENGTH} characters.`);
      return;
    }
    setNote(null);
    onDraftChange("");
    if (has(tag)) return;
    if (full) {
      setNote(`A card can have at most ${MAX_TAGS} tags.`);
      return;
    }
    onChange([...tags, tag]);
  }

  const typed = tagKey(draft);
  const offered = suggestions
    .filter((s) => !has(s) && (!typed || tagKey(s).includes(typed)))
    .slice(0, 8);

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-[13px] font-medium text-ink-soft"
      >
        Tags
      </label>
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags on this card">
          {tags.map((t) => (
            <li key={tagKey(t)}>
              <button
                type="button"
                onClick={() => onChange(tags.filter((x) => x !== t))}
                className="inline-flex min-h-8 items-center gap-1 rounded-full bg-accent-soft px-3 text-[13px] font-medium text-accent"
                aria-label={`Remove tag ${t}`}
              >
                {t}
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={inputId}
          value={draft}
          maxLength={MAX_TAG_LENGTH + 10}
          disabled={full}
          placeholder={full ? "Tag limit reached" : "Add a tag, like Vintage"}
          enterKeyHint="done"
          autoComplete="off"
          onChange={(e) => {
            const v = e.target.value;
            // A comma ends a tag, so "vintage, trade" adds two.
            if (v.includes(",")) {
              const parts = v.split(",");
              const last = parts.pop() ?? "";
              let next = tags;
              for (const p of parts) {
                const tag = cleanTag(p);
                if (
                  tag &&
                  tag.length <= MAX_TAG_LENGTH &&
                  next.length < MAX_TAGS &&
                  !next.some((x) => tagKey(x) === tagKey(tag))
                )
                  next = [...next, tag];
              }
              if (next !== tags) onChange(next);
              onDraftChange(last.trimStart());
              return;
            }
            onDraftChange(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // Enter adds the tag instead of submitting the card form.
              if (cleanTag(draft)) {
                e.preventDefault();
                add(draft);
              }
            } else if (e.key === "Backspace" && !draft && tags.length) {
              onChange(tags.slice(0, -1));
            }
          }}
          className={inputClass}
        />
        {cleanTag(draft) && (
          <button
            type="button"
            onClick={() => add(draft)}
            className="shrink-0 rounded-xl bg-accent-soft px-3 text-sm font-semibold text-accent"
          >
            Add
          </button>
        )}
      </div>
      {note && <p className="text-[13px] text-neg">{note}</p>}
      {offered.length > 0 && !full && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] text-muted">Used before:</span>
          {offered.map((s) => (
            <button
              key={tagKey(s)}
              type="button"
              onClick={() => add(s)}
              className="inline-flex min-h-8 items-center rounded-full border border-line px-3 text-[13px] text-ink-soft active:bg-sunken"
              aria-label={`Add tag ${s}`}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The card's tags plus whatever is still typed in the box, for saving. */
export function pendingTags(tags: string[], draft: string): string[] {
  const tag = cleanTag(draft);
  if (!tag || tags.some((t) => tagKey(t) === tagKey(tag))) return tags;
  return [...tags, tag];
}
