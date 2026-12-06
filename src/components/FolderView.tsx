"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCollection } from "@/lib/data/use-collection";
import { cardMatches } from "@/lib/data/local-store";
import {
  CARD_SORTS,
  isCardSort,
  setCardSort,
  sortCards,
  useCardSort,
} from "@/lib/card-sort";
import {
  cardPassesFilters,
  filterOptions,
  hasFilters,
  NO_FILTERS,
  pruneFilters,
  type CardFilters,
} from "@/lib/card-filter";
import { allTags } from "@/lib/tags";
import { savedSuggestions } from "@/lib/pricing/cache";
import {
  CONDITIONS,
  GRADING_COMPANIES,
  type CardType,
  type Condition,
  type GradingCompany,
} from "@/lib/data/types";
import { CardEditForm } from "./CardEditForm";
import { CardMoney, CardTotals, money } from "./CardMoney";
import { downloadExport } from "./ExportButton";
import { MoreMenu } from "./MoreMenu";
import { FilterButton, FilterPanel } from "./FolderFilters";
import { FolderEditForm } from "./FolderEditForm";
import { SearchField } from "./SearchField";
import { SuggestedPrice } from "./SuggestedPrice";
import { SyncBadge } from "./SyncBadge";
import { pendingTags, TagInput } from "./TagInput";
import { useDragReorder } from "./useDragReorder";
import { BulkBar } from "./BulkBar";
import {
  backButtonClass,
  buttonClass,
  cardClass,
  chipClass,
  dangerLinkClass,
  gradeChipClass,
  inputClass,
  labelClass,
  linkClass,
  profitTone,
  segmentClass,
  segmentItemClass,
  tagChipClass,
} from "./ui";

export function FolderView() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const router = useRouter();
  const { store, status, run, syncNow } = useCollection();

  const [type, setType] = useState<CardType>("raw");
  const [name, setName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [condition, setCondition] = useState<Condition>("NM");
  const [company, setCompany] = useState<GradingCompany>("PSA");
  const [grade, setGrade] = useState("10");
  const [cert, setCert] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [filterState, setFilters] = useState<CardFilters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [openCard, setOpenCard] = useState<string | null>(null);
  const [editCard, setEditCard] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editingFolder, setEditingFolder] = useState(false);
  // Select mode: tap cards to pick several, then move or delete them at once.
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [exportError, setExportError] = useState<string | null>(null);
  // Opening a folder from a search on the home screen carries the text over.
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const addFormRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [prices, setPrices] = useState<Record<string, number | null>>({});
  const onPrice = useCallback(
    (cardId: string, price: number | null) =>
      setPrices((p) => (p[cardId] === price ? p : { ...p, [cardId]: price })),
    [],
  );

  const cards = store?.getFolder(id) ? store.listCardSummaries(id) : [];
  const { drag, itemProps, offset } = useDragReorder(
    cards.map((c) => c.id),
    (order) => run((s) => s.reorderCards(id, order)),
  );
  const sort = useCardSort(id);
  let savedCache: ReturnType<typeof savedSuggestions> | null = null;
  // Read only when sorting by value, and once per render.
  function savedPrices() {
    return (savedCache ??= savedSuggestions(cards));
  }
  const sorted = sortCards(cards, sort, (c) => {
    // A card's value: its TCGplayer suggested price when there is one, else
    // the market value entered with its newest buy.
    const live = prices[c.id];
    if (live != null) return live;
    const saved = savedPrices()[c.id]?.price;
    if (saved != null) return saved;
    return store?.listPurchases(c.id)[0]?.buy_price ?? null;
  });
  // Only offer filter choices some card in the folder has, and drop any
  // choice that stopped matching a card (its last tag was removed, say).
  const folderTags = allTags(cards);
  const options = filterOptions(cards, folderTags);
  const filters = pruneFilters(filterState, options);
  const filtering = hasFilters(filters);
  // While searching, filtering or sorting, dragging is off: with a search or
  // filter only some cards show, and a sort decides the order itself.
  const searching = query.trim() !== "";
  const narrowed = searching || filtering;
  const shown = narrowed
    ? sorted.filter(
        (c) => cardMatches(c, query) && cardPassesFilters(c, filters),
      )
    : sorted;
  const canDrag =
    cards.length > 1 && !narrowed && sort === "custom" && !selecting;

  // When the add form opens, bring it into view and put the cursor in the
  // name field so the card can be typed right away.
  useEffect(() => {
    if (!adding) return;
    addFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    nameRef.current?.focus({ preventScroll: true });
  }, [adding]);

  if (!store) return <p className="mt-6 text-muted">Loading…</p>;

  const folder = store.getFolder(id);
  if (!folder) {
    return (
      <div className="mt-6 flex flex-col gap-3">
        <p>This folder doesn&apos;t exist anymore.</p>
        <Link href="/" className={backButtonClass}>
          <span aria-hidden="true">‹</span> Back to folders
        </Link>
      </div>
    );
  }

  const totals = cards.reduce(
    (t, c) => ({
      cost: t.cost + c.total_cost,
      received: t.received + c.total_received,
      profit: t.profit + c.realized_profit,
    }),
    { cost: 0, received: 0, profit: 0 },
  );

  function add(e: React.FormEvent) {
    e.preventDefault();
    const before = store!.listCardSummaries(id).length;
    const { error, value } = run((s) =>
      type === "raw"
        ? s.addCard({
            type,
            folder_id: id,
            name,
            card_number: cardNumber,
            condition,
            tags: pendingTags(tags, tagDraft),
          })
        : s.addCard({
            type,
            folder_id: id,
            name,
            card_number: cardNumber,
            grading_company: company,
            grade: Number(grade),
            cert_number: cert,
            tags: pendingTags(tags, tagDraft),
          }),
    );
    setError(error ?? null);
    if (error) return;
    const merged = store!.listCardSummaries(id).length === before;
    setNotice(
      merged ? "This card was already in the folder in that condition." : null,
    );
    // Open the card so its buy can be entered right away.
    if (value) setOpenCard(value.id);
    setName("");
    setCardNumber("");
    setCert("");
    setTags([]);
    setTagDraft("");
    setAdding(false);
    // Show the whole folder again so the new card isn't hidden by a search
    // or filter.
    setQuery("");
    setFilters(NO_FILTERS);
  }

  function openAddForm() {
    setError(null);
    setNotice(null);
    setAdding(true);
  }

  function closeAddForm() {
    setError(null);
    setAdding(false);
  }

  async function exportFolder() {
    try {
      if (!store) return;
      await downloadExport(store, id);
      setExportError(null);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "Export failed");
    }
  }

  function startSelecting() {
    setSelecting(true);
    setSelected([]);
    setAdding(false);
    setEditCard(null);
    setOpenCard(null);
    setError(null);
    setNotice(null);
    setConfirmDelete(false);
  }

  function stopSelecting() {
    setSelecting(false);
    setSelected([]);
  }

  function toggle(cardId: string) {
    setSelected((s) =>
      s.includes(cardId) ? s.filter((x) => x !== cardId) : [...s, cardId],
    );
  }

  // Only cards still in this folder count (another device may have moved or
  // deleted one), in the order they are listed.
  const picked = shown.filter((c) => selected.includes(c.id)).map((c) => c.id);
  const allShownPicked = shown.length > 0 && picked.length === shown.length;
  const plural = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

  function moveSelected(targetId: string) {
    const target = store!.getFolder(targetId);
    const { error, value } = run((s) => s.moveCards(picked, targetId));
    if (error || !value) {
      setNotice(error ?? "Those cards could not be moved.");
      return;
    }
    const { moved, skipped } = value;
    const parts: string[] = [];
    if (moved.length)
      parts.push(`Moved ${plural(moved.length)} to ${target?.name}.`);
    if (skipped.length)
      parts.push(
        `${plural(skipped.length)} stayed here because ${target?.name} already has ${skipped.length === 1 ? "it" : "them"}.`,
      );
    setNotice(parts.join(" "));
    if (skipped.length) setSelected(skipped);
    else stopSelecting();
  }

  function deleteSelected() {
    const n = picked.length;
    run((s) => s.deleteCards(picked));
    setNotice(`Deleted ${plural(n)}.`);
    stopSelecting();
  }

  function removeFolder() {
    run((s) => s.deleteFolder(id));
    router.push("/");
  }

  const fieldLabel =
    "flex min-w-0 flex-col gap-1 text-[13px] font-medium text-ink-soft";

  return (
    <section className={`flex flex-col gap-5 ${selecting ? "pb-44" : "pb-20"}`}>
      <div className="flex flex-col">
        <Link href="/" className={backButtonClass}>
          <span aria-hidden="true">‹</span> Back to folders
        </Link>
        {editingFolder ? (
          <div className="mt-3">
            <FolderEditForm
              folder={folder}
              run={run}
              onDone={() => setEditingFolder(false)}
            />
          </div>
        ) : (
          <>
            <div className="mt-3 flex items-start justify-between gap-3">
              <h2 className="min-w-0 text-[32px] font-bold leading-tight tracking-tight break-words">
                {folder.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingFolder(true)}
                className={`mt-3 shrink-0 text-sm ${linkClass}`}
                aria-label={`Edit folder ${folder.name}`}
              >
                Edit
              </button>
            </div>
            <p className="text-sm text-muted">
              {folder.description ? `${folder.description} · ` : ""}
              {cards.length} {cards.length === 1 ? "card" : "cards"}
            </p>
          </>
        )}
      </div>

      <SyncBadge status={status} onRetry={() => void syncNow()} />

      {cards.length > 0 && (
        <dl
          className={`${cardClass} grid grid-cols-3 py-3.5`}
          aria-label="Folder totals"
        >
          <div>
            <dt className={labelClass}>Spent</dt>
            <dd className="mt-0.5 text-[17px] font-semibold tabular-nums">
              {money(totals.cost)}
            </dd>
          </div>
          <div className="border-l border-divider pl-3.5">
            <dt className={labelClass}>Received</dt>
            <dd className="mt-0.5 text-[17px] font-semibold tabular-nums">
              {money(totals.received)}
            </dd>
          </div>
          <div className="border-l border-divider pl-3.5">
            <dt className={labelClass}>Profit</dt>
            <dd
              className={`mt-0.5 text-[17px] font-semibold tabular-nums ${profitTone(totals.profit)}`}
            >
              {money(totals.profit)}
            </dd>
          </div>
        </dl>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 px-1">
          <h3 className={labelClass}>
            Cards (
            {narrowed ? `${shown.length} of ${cards.length}` : cards.length})
          </h3>
          <span className="flex items-center gap-3">
            {exportError && (
              <span role="alert" className="text-xs text-neg">
                {exportError}
              </span>
            )}
            {selecting ? (
              <button
                type="button"
                onClick={stopSelecting}
                className={`text-sm ${linkClass}`}
              >
                Done
              </button>
            ) : (
              <MoreMenu
                label="Folder options"
                items={[
                  ...(cards.length > 0
                    ? [
                        {
                          label: "Export folder to Excel",
                          onSelect: exportFolder,
                        },
                        { label: "Bulk select", onSelect: startSelecting },
                      ]
                    : []),
                  {
                    label: "Delete folder",
                    danger: true,
                    onSelect: () => setConfirmDelete(true),
                  },
                ]}
              />
            )}
          </span>
        </div>
        {confirmDelete && !selecting && (
          <div
            role="alertdialog"
            aria-labelledby="delete-folder-title"
            className="flex flex-col gap-3 rounded-2xl border border-neg/30 bg-surface px-4 py-3 shadow-tile"
          >
            <p id="delete-folder-title" className="text-[15px] text-ink">
              Delete this folder and{" "}
              {cards.length === 0
                ? "everything in it"
                : `its ${plural(cards.length)}`}
              ? This can&apos;t be undone.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={removeFolder}
                autoFocus
                className="min-h-11 rounded-xl bg-neg-soft px-4 text-[15px] font-semibold text-neg active:opacity-80"
              >
                Delete folder
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-11 rounded-xl border border-line bg-surface px-4 text-[15px] font-semibold text-ink active:bg-sunken"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        {cards.length > 0 && (
          <SearchField
            value={query}
            onChange={setQuery}
            label="Search this folder"
            placeholder="Search by name, number or cert"
          />
        )}
        {cards.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <label className="flex min-w-0 items-center gap-2 text-[13px] text-muted">
              Sort
              <select
                value={sort}
                onChange={(e) => {
                  if (isCardSort(e.target.value))
                    setCardSort(id, e.target.value);
                }}
                className="min-w-0 rounded-lg border border-field-line bg-field px-2 py-1 text-base font-medium text-ink"
              >
                {CARD_SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <FilterButton
              filters={filters}
              open={filtersOpen}
              onToggle={() => setFiltersOpen((o) => !o)}
              controls="folder-filters"
            />
          </div>
        )}
        {cards.length > 1 && filtersOpen && (
          <FilterPanel
            id="folder-filters"
            filters={filters}
            options={options}
            onChange={setFilters}
          />
        )}
        {selecting && (
          <div className="flex items-center justify-between gap-3 px-1 text-[13px] text-muted">
            <span aria-live="polite">
              {picked.length
                ? `${plural(picked.length)} selected`
                : "Tap cards to select them."}
            </span>
            {shown.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSelected(allShownPicked ? [] : shown.map((c) => c.id))
                }
                className={`text-sm ${linkClass}`}
              >
                {allShownPicked ? "Clear" : "Select all"}
              </button>
            )}
          </div>
        )}
        {canDrag && (
          <p className="px-1 text-[13px] text-muted">
            Press and hold a card, then drag it to change the order.
          </p>
        )}
        {cards.length > 1 && sort !== "custom" && !selecting && (
          <p className="px-1 text-[13px] text-muted">
            Choose Custom order to drag cards into your own order.
          </p>
        )}
        {cards.length === 0 ? (
          <p className={`${cardClass} text-muted`}>
            No cards in this folder yet. Tap + Add card to add one.
          </p>
        ) : shown.length === 0 ? (
          <p className={`${cardClass} text-muted`}>
            {filtering
              ? `No cards in this folder match ${searching ? `“${query.trim()}” and ` : ""}these filters.`
              : `No cards in this folder match “${query.trim()}”.`}
            {filtering && (
              <>
                {" "}
                <button
                  type="button"
                  onClick={() => setFilters(NO_FILTERS)}
                  className={linkClass}
                >
                  Clear filters
                </button>
              </>
            )}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {shown.map((c, i) =>
              selecting ? (
                <li key={c.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={selected.includes(c.id)}
                    onClick={() => toggle(c.id)}
                    className={`${cardClass} flex w-full items-start gap-3 text-left ${
                      selected.includes(c.id) ? "ring-2 ring-accent" : ""
                    }`}
                  >
                    <Check on={selected.includes(c.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-semibold">
                        {c.name}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
                        #{c.card_number}
                        {c.type === "raw" ? (
                          <span className={chipClass}>{c.condition}</span>
                        ) : (
                          <>
                            <span className={gradeChipClass}>
                              {c.grading_company} {c.grade}
                            </span>
                            <span>cert {c.cert_number}</span>
                          </>
                        )}
                        <Tags tags={c.tags} />
                        <span>· {c.quantity_owned} owned</span>
                      </span>
                    </span>
                  </button>
                </li>
              ) : (
                <li
                  key={c.id}
                  {...(canDrag ? itemProps(c.id) : {})}
                  style={
                    drag
                      ? { transform: `translateY(${offset(i)}px)` }
                      : undefined
                  }
                  className={`${cardClass} relative select-none [-webkit-touch-callout:none] [&_input]:select-text ${
                    drag?.id === c.id
                      ? "z-10 scale-[1.02] cursor-grabbing shadow-float ring-2 ring-accent/40"
                      : drag
                        ? "transition-transform duration-150"
                        : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        {canDrag && <Grip />}
                        <span className="block truncate text-[16px] font-semibold">
                          {c.name}
                        </span>
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
                        #{c.card_number}
                        {c.type === "raw" ? (
                          <span className={chipClass}>{c.condition}</span>
                        ) : (
                          <>
                            <span className={gradeChipClass}>
                              {c.grading_company} {c.grade}
                            </span>
                            <span>cert {c.cert_number}</span>
                          </>
                        )}
                        <Tags tags={c.tags} />
                      </span>
                    </span>
                    <span className="flex shrink-0 gap-3 text-sm">
                      <button
                        type="button"
                        aria-expanded={editCard === c.id}
                        onClick={() =>
                          setEditCard(editCard === c.id ? null : c.id)
                        }
                        className={linkClass}
                        aria-label={`Edit ${c.name}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => run((s) => s.deleteCard(c.id))}
                        className={dangerLinkClass}
                        aria-label={`Remove ${c.name}`}
                      >
                        Remove
                      </button>
                    </span>
                  </div>
                  {editCard === c.id && (
                    <CardEditForm
                      store={store}
                      card={c}
                      tagSuggestions={allTags(store.allData().cards)}
                      run={run}
                      onDone={() => setEditCard(null)}
                    />
                  )}
                  {c.type === "raw" && (
                    <SuggestedPrice card={c} onPrice={onPrice} />
                  )}
                  <CardTotals card={c} />
                  <button
                    type="button"
                    aria-expanded={openCard === c.id}
                    onClick={() => setOpenCard(openCard === c.id ? null : c.id)}
                    className="mt-3 w-full rounded-xl bg-accent-soft py-2 text-sm font-semibold text-accent"
                  >
                    {openCard === c.id
                      ? "Hide buys and sells"
                      : "Buys and sells"}
                  </button>
                  {openCard === c.id && (
                    <CardMoney
                      store={store}
                      card={c}
                      run={run}
                      suggestedPrice={prices[c.id]}
                    />
                  )}
                </li>
              ),
            )}
          </ul>
        )}
      </div>

      {notice && <p className="px-1 text-sm text-muted">{notice}</p>}

      {adding && (
        <form
          id="add-card"
          ref={addFormRef}
          onSubmit={add}
          className={`${cardClass} flex scroll-mt-4 flex-col gap-2.5 py-4`}
          aria-label="Add card"
        >
          <h3 className="text-[17px] font-semibold">Add a card</h3>
          <div
            className={segmentClass}
            role="radiogroup"
            aria-label="Card type"
          >
            {(["raw", "slab"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={type === t}
                onClick={() => setType(t)}
                className={segmentItemClass(type === t)}
              >
                {t === "raw" ? "Raw" : "Slab (graded)"}
              </button>
            ))}
          </div>
          <input
            ref={nameRef}
            aria-label="Card name"
            placeholder="Card name, like Charizard"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
          <input
            aria-label="Card number"
            placeholder="Card number, like 4/102"
            value={cardNumber}
            onChange={(e) => setCardNumber(e.target.value)}
            className={inputClass}
          />
          {type === "raw" ? (
            <label className={fieldLabel}>
              Condition
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as Condition)}
                className={inputClass}
              >
                {CONDITIONS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <label className={fieldLabel}>
                Grading company
                <select
                  value={company}
                  onChange={(e) => setCompany(e.target.value as GradingCompany)}
                  className={inputClass}
                >
                  {GRADING_COMPANIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className={fieldLabel}>
                Grade
                <input
                  type="number"
                  min={1}
                  max={10}
                  step={0.5}
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className={inputClass}
                />
              </label>
              <input
                aria-label="Cert number"
                placeholder="Cert number"
                value={cert}
                onChange={(e) => setCert(e.target.value)}
                className={`${inputClass} col-span-2`}
              />
            </div>
          )}
          <TagInput
            tags={tags}
            onChange={setTags}
            suggestions={allTags(store.allData().cards)}
            draft={tagDraft}
            onDraftChange={setTagDraft}
          />
          {error && <p className="text-sm text-neg">{error}</p>}
          <div className="flex items-center gap-4">
            <button type="submit" className={buttonClass}>
              Add to folder
            </button>
            <button
              type="button"
              onClick={closeAddForm}
              className={`text-sm ${linkClass}`}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {selecting && (
        <BulkBar
          count={picked.length}
          folders={store.listFolders().filter((f) => f.id !== id)}
          onMove={moveSelected}
          onDelete={deleteSelected}
        />
      )}

      {!adding && !selecting && (
        <button
          type="button"
          onClick={openAddForm}
          className="fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] rounded-full bg-accent px-5 py-3 text-[15px] font-semibold text-accent-ink shadow-float"
        >
          + Add card
        </button>
      )}
    </section>
  );
}

/** Round tick shown on each card in select mode. */
function Check({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
        on ? "border-accent bg-accent text-accent-ink" : "border-field-line"
      }`}
    >
      {on && (
        <svg viewBox="0 0 12 12" width="12" height="12" fill="none">
          <path
            d="M2.5 6.2 5 8.5l4.5-5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}

/** A card's tags, as small pills after its grade or condition. */
function Tags({ tags }: { tags?: string[] }) {
  return (tags ?? []).map((t) => (
    <span key={t} className={tagChipClass}>
      {t}
    </span>
  ));
}

/** Dotted handle beside a card's name, hinting that it can be dragged. */
function Grip() {
  return (
    <svg
      viewBox="0 0 10 16"
      width="8"
      height="13"
      fill="currentColor"
      className="shrink-0 text-faint"
      aria-hidden="true"
    >
      {[2, 8, 14].map((y) =>
        [2, 8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />),
      )}
    </svg>
  );
}
