"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCollection } from "@/lib/data/use-collection";
import { ExportButton } from "./ExportButton";
import { SearchField } from "./SearchField";
import { SyncBadge } from "./SyncBadge";
import { useDragReorder } from "./useDragReorder";
import { ACTION_WIDTH, useSwipeActions } from "./useSwipeActions";
import type { Folder } from "@/lib/data/types";
import {
  buttonClass,
  secondaryButtonClass,
  cardClass,
  chipClass,
  gradeChipClass,
  inputClass,
  labelClass,
  linkClass,
} from "./ui";

export function FolderList() {
  const { store, status, run, syncNow } = useCollection();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const folders = store ? store.listFolders() : [];
  // Rows sit flush in one tile, so there is no gap between them. Each row is
  // a link, so a press on it may start a drag (only form fields may not).
  const { drag, itemProps, offset } = useDragReorder(
    folders.map((f) => f.id),
    (order) => run((s) => s.reorderFolders(order)),
    {
      gap: 0,
      noDrag:
        "input, select, textarea, label, [contenteditable], [data-swipe-action]",
    },
  );
  // Swipe a folder left to show Delete. A drag to reorder turns it off.
  const swipe = useSwipeActions({ disabled: drag !== null });
  /** The folder waiting for "Delete" to be confirmed. */
  const [confirming, setConfirming] = useState<Folder | null>(null);

  // When the new-folder form opens, bring it into view and put the cursor in
  // the name field so the folder can be named right away.
  useEffect(() => {
    if (!creating) return;
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    nameRef.current?.focus({ preventScroll: true });
  }, [creating]);

  if (!store) return <p className="mt-6 text-muted">Loading…</p>;

  const counts = store.countCardsByFolder();
  const hasCards = Object.values(counts).some((n) => n > 0);
  const searching = hasCards && query.trim() !== "";
  const results = searching ? store.searchCards(query) : [];
  const folderName = new Map(folders.map((f) => [f.id, f.name]));

  function create(e: React.FormEvent) {
    e.preventDefault();
    const { error } = run((s) => s.createFolder({ name, description }));
    setError(error ?? null);
    if (!error) {
      setName("");
      setDescription("");
      setCreating(false);
    }
  }

  function askToDelete(folder: Folder) {
    // An empty folder goes right away, like deleting a row in iOS. One with
    // cards asks first, since its cards and their buys and sells go too.
    if ((counts[folder.id] ?? 0) === 0) {
      run((s) => s.deleteFolder(folder.id));
      swipe.close();
    } else {
      // Close the row first: a tap outside an open row is swallowed, and the
      // dialog's buttons are outside it.
      swipe.close();
      setConfirming(folder);
    }
  }

  function confirmDelete() {
    if (!confirming) return;
    run((s) => s.deleteFolder(confirming.id));
    setConfirming(null);
  }

  function cancelDelete() {
    setConfirming(null);
  }

  function openForm() {
    setError(null);
    setCreating(true);
  }

  function closeForm() {
    setError(null);
    setCreating(false);
  }

  return (
    <section className="mt-4 flex flex-col gap-6 pb-20">
      <SyncBadge status={status} onRetry={() => void syncNow()} />

      {hasCards && (
        <SearchField
          value={query}
          onChange={setQuery}
          label="Search all folders"
          placeholder="Search your cards"
        />
      )}

      {searching && (
        <div className="flex flex-col gap-2">
          <h2 className={`px-1 ${labelClass}`}>
            {results.length} {results.length === 1 ? "match" : "matches"}
          </h2>
          {results.length === 0 ? (
            <p className={`${cardClass} text-muted`}>
              You don&apos;t have a card matching “{query.trim()}” in any
              folder.
            </p>
          ) : (
            <ul className="overflow-hidden rounded-2xl bg-surface shadow-tile">
              {results.map((c) => (
                <li
                  key={c.id}
                  className="border-t border-divider first:border-t-0"
                >
                  <Link
                    href={`/folder?id=${c.folder_id}&q=${encodeURIComponent(query.trim())}`}
                    className="flex items-center gap-3 px-4 py-3 active:bg-sunken"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">
                        {c.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
                        #{c.card_number}
                        {c.type === "raw" ? (
                          <span className={chipClass}>{c.condition}</span>
                        ) : (
                          <span className={gradeChipClass}>
                            {c.grading_company} {c.grade}
                          </span>
                        )}
                        <span className="truncate">
                          in {folderName.get(c.folder_id) ?? "a folder"}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] text-muted tabular-nums">
                      {c.quantity_owned} owned
                    </span>
                    <span aria-hidden className="text-faint">
                      ›
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className={`flex flex-col gap-2 ${searching ? "hidden" : ""}`}>
        <div className="flex items-center justify-between gap-3 px-1">
          <h2 className={labelClass}>Folders</h2>
          {folders.length > 0 && <ExportButton store={store} />}
        </div>
        {folders.length > 0 && (
          <p className="px-1 text-[13px] text-muted">
            {folders.length > 1 &&
              "Press and hold a folder, then drag it to change the order. "}
            Swipe a folder left to delete it.
          </p>
        )}
        {folders.length === 0 ? (
          <p className={`${cardClass} text-muted`}>
            No folders yet. Tap New folder to start adding cards.
          </p>
        ) : (
          <ul
            className={`rounded-2xl bg-surface shadow-tile ${drag ? "" : "overflow-hidden"}`}
          >
            {folders.map((f, i) => {
              const dragProps = itemProps(f.id);
              const swipeProps = swipe.rowProps(f.id);
              const x = swipe.offsetX(f.id);
              return (
                <li
                  key={f.id}
                  {...swipeProps}
                  ref={dragProps.ref}
                  onMouseDown={dragProps.onMouseDown}
                  onTouchStart={(e) => {
                    swipeProps.onTouchStart(e);
                    dragProps.onTouchStart(e);
                  }}
                  style={
                    drag
                      ? { transform: `translateY(${offset(i)}px)` }
                      : undefined
                  }
                  className={`relative touch-pan-y overflow-hidden border-t border-divider select-none first:rounded-t-2xl first:border-t-0 last:rounded-b-2xl [-webkit-touch-callout:none] ${
                    drag?.id === f.id
                      ? "z-10 scale-[1.02] cursor-grabbing rounded-2xl border-transparent bg-surface shadow-float ring-2 ring-accent/40"
                      : drag
                        ? "bg-surface transition-transform duration-150"
                        : ""
                  }`}
                >
                  {x < 0 && (
                    <button
                      type="button"
                      data-swipe-action
                      onClick={() => askToDelete(f)}
                      style={{ width: Math.max(ACTION_WIDTH, -x) }}
                      className="absolute inset-y-0 right-0 flex items-center justify-center bg-red-600 text-[15px] font-semibold text-white"
                    >
                      Delete
                    </button>
                  )}
                  <Link
                    href={`/folder?id=${f.id}`}
                    draggable={false}
                    style={x ? { transform: `translateX(${x}px)` } : undefined}
                    className={`relative flex items-center gap-3 bg-surface px-4 py-3 [-webkit-touch-callout:none] active:bg-sunken ${
                      swipe.swiping(f.id)
                        ? ""
                        : "transition-transform duration-200 ease-out"
                    }`}
                  >
                    <span
                      aria-hidden
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-lg text-accent"
                    >
                      ▦
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">
                        {f.name}
                      </span>
                      {f.description && (
                        <span className="block truncate text-[13px] text-muted">
                          {f.description}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-[13px] text-muted tabular-nums">
                      {counts[f.id] ?? 0}{" "}
                      {counts[f.id] === 1 ? "card" : "cards"}
                    </span>
                    <span aria-hidden className="text-faint">
                      ›
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {creating && (
        <form
          ref={formRef}
          onSubmit={create}
          className={`${cardClass} flex scroll-mt-4 flex-col gap-2.5 py-4`}
          aria-label="New folder"
        >
          <h2 className="text-[17px] font-semibold">New folder</h2>
          <input
            ref={nameRef}
            aria-label="Folder name"
            placeholder="Folder name, like Main binder"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
          <input
            aria-label="Description (optional)"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
          {error && <p className="text-sm text-neg">{error}</p>}
          <div className="flex items-center gap-4">
            <button type="submit" className={buttonClass}>
              Create folder
            </button>
            <button
              type="button"
              onClick={closeForm}
              className={`text-sm ${linkClass}`}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {confirming && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center"
          onClick={cancelDelete}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-folder-title"
            className={`${cardClass} flex w-full max-w-sm flex-col gap-3 py-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-folder-title" className="text-[17px] font-semibold">
              Delete “{confirming.name}”?
            </h2>
            <p className="text-[15px] text-ink-soft">
              Its {counts[confirming.id] ?? 0}{" "}
              {counts[confirming.id] === 1 ? "card" : "cards"} will be deleted
              too, with their buys and sells. This can’t be undone.
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-red-600 px-4 py-2.5 font-semibold text-white active:opacity-90"
              >
                Delete folder and cards
              </button>
              <button
                type="button"
                onClick={cancelDelete}
                className={secondaryButtonClass}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {!creating && (
        <button
          type="button"
          onClick={openForm}
          className="fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] rounded-full bg-accent px-5 py-3 text-[15px] font-semibold text-accent-ink shadow-float"
        >
          + New folder
        </button>
      )}
    </section>
  );
}
