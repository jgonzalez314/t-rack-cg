"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { isNativeApp } from "@/lib/config";
import { clearThisDevice } from "@/lib/data/use-collection";
import { createClient } from "@/lib/supabase/client";

/**
 * Deletes the account and everything in it, on the server and this device.
 * Apple requires this in any app where people can make an account.
 */
export function DeleteAccountButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleClick() {
    setMessage(null);
    if (!navigator.onLine) {
      setMessage("Go online to delete your account.");
      return;
    }
    if (
      !window.confirm(
        "Delete your account? All your folders, cards, purchases and sales will be deleted for good. This can't be undone.",
      )
    )
      return;
    setBusy(true);
    try {
      const res = await apiFetch("/api/account", { method: "DELETE" });
      const body = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
      } | null;
      if (!res.ok || !body?.ok)
        throw new Error(body?.message ?? "Couldn't delete your account");
    } catch (e) {
      setMessage(
        e instanceof TypeError
          ? "Couldn't reach the server, try again."
          : e instanceof Error
            ? e.message
            : "Couldn't delete your account",
      );
      setBusy(false);
      return;
    }
    await clearThisDevice();
    // The account is gone, so this only clears the session saved here.
    await createClient()
      .auth.signOut({ scope: "local" })
      .catch(() => {});
    window.location.replace(isNativeApp ? "/" : "/login");
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="text-[13px] font-medium text-neg"
      >
        {busy ? "Deleting account…" : "Delete my account"}
      </button>
      {message && <p className="text-xs text-muted">{message}</p>}
    </div>
  );
}
