"use client";

import { useId } from "react";
import {
  countFilters,
  NO_FILTERS,
  setKind,
  toggle,
  type CardFilters,
  type FilterOptions,
} from "@/lib/card-filter";
import { tagKey } from "@/lib/tags";
import { cardClass, filterChipClass, labelClass, linkClass } from "./ui";

/**
 * The Filter button that sits beside the Sort menu. Its badge counts the
 * choices that are on.
 */
export function FilterButton({
  filters,
  open,
  onToggle,
  controls,
}: {
  filters: CardFilters;
  open: boolean;
  onToggle: () => void;
  controls: string;
}) {
  const n = countFilters(filters);
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-medium ${
        n ? "border-accent text-accent" : "border-field-line text-ink"
      } bg-field`}
    >
      <svg
        viewBox="0 0 16 16"
        width="13"
        height="13"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M2 4h12M4.5 8h7M7 12h2" />
      </svg>
      Filter
      {n > 0 && (
        <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-ink">
          {n}
        </span>
      )}
    </button>
  );
}

/** Chips for every filter group the folder's cards have something for. */
export function FilterPanel({
  id,
  filters,
  options,
  onChange,
}: {
  id: string;
  filters: CardFilters;
  options: FilterOptions;
  onChange: (filters: CardFilters) => void;
}) {
  const f = filters;
  const showSlab = options.hasSlabs && f.kind !== "raw";
  const showRaw = options.hasRaw && f.kind !== "slab";
  return (
    <div
      id={id}
      className={`${cardClass} flex flex-col gap-3.5 py-3.5`}
      role="group"
      aria-label="Filter cards"
    >
      {options.hasRaw && options.hasSlabs && (
        <Group label="Graded or raw">
          {(
            [
              ["all", "All"],
              ["slab", "Graded"],
              ["raw", "Raw"],
            ] as const
          ).map(([kind, label]) => (
            <Chip
              key={kind}
              on={f.kind === kind}
              onClick={() => onChange(setKind(f, kind))}
            >
              {label}
            </Chip>
          ))}
        </Group>
      )}
      {options.tags.length > 0 && (
        <Group label="Tags">
          {options.tags.map((t) => (
            <Chip
              key={tagKey(t)}
              on={f.tags.some((x) => tagKey(x) === tagKey(t))}
              onClick={() => onChange({ ...f, tags: toggle(f.tags, t) })}
            >
              {t}
            </Chip>
          ))}
        </Group>
      )}
      {showSlab && options.companies.length > 0 && (
        <Group label="Grading company">
          {options.companies.map((c) => (
            <Chip
              key={c}
              on={f.companies.includes(c)}
              onClick={() =>
                onChange({ ...f, companies: toggle(f.companies, c) })
              }
            >
              {c}
            </Chip>
          ))}
        </Group>
      )}
      {showSlab && options.grades.length > 0 && (
        <Group label="Grade">
          {options.grades.map((g) => (
            <Chip
              key={g}
              on={f.grades.includes(g)}
              onClick={() => onChange({ ...f, grades: toggle(f.grades, g) })}
            >
              {g}
            </Chip>
          ))}
        </Group>
      )}
      {showRaw && options.conditions.length > 0 && (
        <Group label="Raw condition">
          {options.conditions.map((c) => (
            <Chip
              key={c}
              on={f.conditions.includes(c)}
              onClick={() =>
                onChange({ ...f, conditions: toggle(f.conditions, c) })
              }
            >
              {c}
            </Chip>
          ))}
        </Group>
      )}
      {countFilters(f) > 0 && (
        <button
          type="button"
          onClick={() => onChange(NO_FILTERS)}
          className={`self-start text-sm ${linkClass}`}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

function Group({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-col gap-1.5"
    >
      <span id={labelId} className={labelClass}>
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={filterChipClass(on)}
    >
      {children}
    </button>
  );
}
