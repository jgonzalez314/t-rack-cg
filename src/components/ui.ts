// Shared class names for design A ("Clean light"). Colors come from the theme
// tokens in globals.css, so each one also has a dark version.
export const inputClass =
  "block w-full min-w-0 rounded-xl border border-field-line bg-field px-3 py-2.5 text-base text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";
export const buttonClass =
  "rounded-xl bg-accent px-4 py-2.5 font-semibold text-accent-ink shadow-float active:opacity-90 disabled:opacity-50";
export const secondaryButtonClass =
  "rounded-xl border border-line bg-surface px-4 py-2.5 font-semibold text-ink active:bg-sunken";
/** A white rounded tile on the grey page, like an iOS grouped list. */
export const cardClass = "rounded-2xl bg-surface px-4 py-3 shadow-tile";
/** Small uppercase label above a number. */
export const labelClass =
  "text-[11px] font-semibold uppercase tracking-wide text-muted";
/** Grey pill for a condition, like NM. */
export const chipClass =
  "rounded-md bg-sunken px-1.5 py-px text-[11px] font-semibold text-ink-soft";
/** Blue pill for a grade, like PSA 10. */
export const gradeChipClass =
  "rounded-md bg-accent-soft px-1.5 py-px text-[11px] font-semibold text-accent";
/** Outlined pill for a tag the user put on a card, like Vintage. */
export const tagChipClass =
  "rounded-full border border-line px-2 py-px text-[11px] font-medium text-ink-soft";
/** A filter choice that can be turned on and off, sized for a thumb. */
export const filterChipClass = (on: boolean) =>
  `inline-flex min-h-9 items-center rounded-full border px-3 text-[13px] font-medium ${
    on
      ? "border-accent bg-accent text-accent-ink"
      : "border-line bg-surface text-ink-soft active:bg-sunken"
  }`;
/** Soft blue pill for going back a level, sized for a thumb (44px tall). */
export const backButtonClass =
  "inline-flex min-h-11 items-center gap-1.5 self-start rounded-xl bg-accent-soft px-4 py-2 text-[15px] font-semibold text-accent active:opacity-80";
export const linkClass = "font-medium text-accent";
export const dangerLinkClass = "font-medium text-neg";
/** Segmented control (Raw / Slab). */
export const segmentClass =
  "flex rounded-[10px] bg-sunken p-0.5 text-sm font-medium";
export const segmentItemClass = (on: boolean) =>
  `flex-1 rounded-lg px-3 py-1.5 text-center ${on ? "bg-surface text-ink shadow-sm" : "text-ink-soft"}`;
export const profitTone = (n: number) =>
  n > 0 ? "text-pos" : n < 0 ? "text-neg" : "";
