"use client";

// The bar along the bottom of a folder in select mode: move the selected
// cards to another folder, or delete them after a second tap to confirm.

import { useEffect, useState } from "react";
import type { Folder } from "@/lib/data/types";
import { cardClass, labelClass, linkClass } from "./ui";

const actionClass =
  "flex-1 rounded-xl px-4 py-2.5 text-[15px] font-semibold disabled:opacity-40";

export function BulkBar({
  count,
  folders,
  onMove,
  onDelete,
}: {
  /** How many cards are selected. */
  count: number;
  /** The folders the cards can go to (not the one they are in). */
  folders: Folder[];
  onMove: (folderId: string) => void;
  onDelete: () => void;
}) {
  const [step, setStep] = useState<"actions" | "move" | "delete">("actions");
  // Nothing selected any more (say, after Clear): back to the buttons.
  useEffect(() => {
    if (count === 0) setStep("actions");
  }, [count]);
  const cards = `${count} ${count === 1 ? "card" : "cards"}`;

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div
        className={`${cardClass} mx-auto flex max-w-xl flex-col gap-3 py-3.5 shadow-float`}
        role="region"
        aria-label="Selected cards"
      >
        {step === "actions" && (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={count === 0}
              onClick={() => setStep("move")}
              className={`${actionClass} bg-accent text-accent-ink`}
            >
              Move{count ? ` ${cards}` : ""}
            </button>
            <button
              type="button"
              disabled={count === 0}
              onClick={() => setStep("delete")}
              className={`${actionClass} bg-neg-soft text-neg`}
            >
              Delete
            </button>
          </div>
        )}

        {step === "move" && (
          <>
            <div className="flex items-center justify-between">
              <h3 className={labelClass}>Move {cards} to</h3>
              <button
                type="button"
                onClick={() => setStep("actions")}
                className={`text-sm ${linkClass}`}
              >
                Cancel
              </button>
            </div>
            {folders.length === 0 ? (
              <p className="text-sm text-muted">
                There is no other folder yet. Make one on the home screen first.
              </p>
            ) : (
              <ul className="-mx-1 flex max-h-[45vh] flex-col overflow-y-auto">
                {folders.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setStep("actions");
                        onMove(f.id);
                      }}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-[15px] font-medium active:bg-sunken"
                    >
                      <span className="min-w-0 truncate">{f.name}</span>
                      <span aria-hidden="true" className="text-faint">
                        ›
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {step === "delete" && (
          <>
            <p className="text-[15px]">
              Delete {cards}? {count === 1 ? "Its" : "Their"} buys and sells are
              deleted too. This can&apos;t be undone.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep("actions");
                  onDelete();
                }}
                className={`${actionClass} bg-neg text-white`}
              >
                Delete {cards}
              </button>
              <button
                type="button"
                onClick={() => setStep("actions")}
                className={`${actionClass} bg-sunken text-ink`}
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
