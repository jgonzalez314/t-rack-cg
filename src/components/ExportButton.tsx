"use client";

import { useState } from "react";
import type { LocalStore } from "@/lib/data/local-store";
import { buildWorkbook, exportFileName } from "@/lib/export/workbook";
import { savedSuggestions } from "@/lib/pricing/cache";
import { isNativeApp } from "@/lib/config";
import { shareFile } from "@/lib/native";

const XLSX_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/**
 * Builds the Excel file and starts the download (in the iPhone app, opens
 * the Share sheet). It is built from saved data, so it works offline.
 * Rejects if the file can't be built or shared.
 */
export async function downloadExport(store: LocalStore, folderId?: string) {
  const data = store.allData();
  const bytes = buildWorkbook(data, {
    folderId,
    suggestions: savedSuggestions(data.cards),
  });
  const name = exportFileName(folderId ? store.getFolder(folderId) : undefined);
  if (isNativeApp) return shareFile(name, bytes);
  const blob = new Blob([bytes as BlobPart], { type: XLSX_TYPE });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser time to start the download before freeing it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Downloads the collection (or one folder) as a formatted Excel file. */
export function ExportButton({
  store,
  folderId,
}: {
  store: LocalStore;
  folderId?: string;
}) {
  const [error, setError] = useState<string | null>(null);

  async function download() {
    try {
      await downloadExport(store, folderId);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={download}
        className="rounded-full bg-accent-soft px-3 py-1 text-[13px] font-semibold text-accent active:opacity-80"
      >
        {folderId ? "Export folder to Excel" : "Export to Excel"}
      </button>
      {error && <p className="text-xs text-neg">{error}</p>}
    </div>
  );
}
