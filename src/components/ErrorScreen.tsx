"use client";

import { useEffect, useState } from "react";
import { reloadForNewVersion } from "@/lib/stale-build";
import { buttonClass } from "./ui";

/**
 * Shown when a screen fails to load. If the app was just updated, it reloads
 * to get the new version; otherwise it offers a button to try again.
 */
export function ErrorScreen({ error }: { error: Error }) {
  const [reloading, setReloading] = useState(true);

  useEffect(() => {
    if (!reloadForNewVersion(error)) setReloading(false);
  }, [error]);

  if (reloading) return <p className="mt-6 px-4 text-muted">Updating…</p>;

  return (
    <div className="mx-auto mt-10 flex max-w-md flex-col items-start gap-3 px-4">
      <h2 className="text-[20px] font-semibold">Something went wrong</h2>
      <p className="text-sm text-muted">
        The app couldn&apos;t open this screen. Your cards are saved.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className={buttonClass}
      >
        Reload
      </button>
    </div>
  );
}
