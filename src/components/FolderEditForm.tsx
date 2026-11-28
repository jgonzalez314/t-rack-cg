"use client";

import { useEffect, useRef, useState } from "react";
import type { LocalStore } from "@/lib/data/local-store";
import type { Folder } from "@/lib/data/types";
import { buttonClass, cardClass, inputClass, secondaryButtonClass } from "./ui";

type Run = <T>(fn: (s: LocalStore) => T) => { value?: T; error?: string };

const fieldLabel = "flex flex-col gap-1 text-[13px] font-medium text-ink-soft";

/** Renames a folder and changes its description. Its cards stay in it. */
export function FolderEditForm({
  folder,
  run,
  onDone,
}: {
  folder: Folder;
  run: Run;
  /** Called after saving or cancelling. */
  onDone: () => void;
}) {
  const [name, setName] = useState(folder.name);
  const [description, setDescription] = useState(folder.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  // Put the cursor in the name field so the folder can be renamed right away.
  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = run((s) =>
      s.updateFolder(folder.id, { name, description }),
    );
    setError(error ?? null);
    if (!error) onDone();
  }

  return (
    <form
      onSubmit={save}
      className={`${cardClass} flex flex-col gap-2.5 py-4`}
      aria-label="Edit folder"
    >
      <h3 className="text-[17px] font-semibold">Edit folder</h3>
      <label className={fieldLabel}>
        Folder name
        <input
          ref={nameRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className={fieldLabel}>
        Description (optional)
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
        />
      </label>
      {error && <p className="text-sm text-neg">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className={buttonClass}>
          Save changes
        </button>
        <button type="button" onClick={onDone} className={secondaryButtonClass}>
          Cancel
        </button>
      </div>
    </form>
  );
}
