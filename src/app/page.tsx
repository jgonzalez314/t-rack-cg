import Link from "next/link";
import { DeleteAccountButton } from "@/components/DeleteAccountButton";
import { FolderList } from "@/components/FolderList";
import { SignedInAs } from "@/components/SignedInAs";
import { SignOutButton } from "@/components/SignOutButton";
import { isLocalMode, isStaticPreview } from "@/lib/config";

// No server work here, so the same page can be bundled in the iPhone app.
// The email is read from the saved session in the browser.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-[32px] font-bold tracking-tight">T-rack-CG</h1>
        {!isLocalMode && <SignOutButton />}
      </header>

      {isLocalMode ? (
        <div className="rounded-2xl border border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn">
          <p className="font-medium">
            {isStaticPreview ? "Preview" : "Local mode"}
          </p>
          {isStaticPreview ? (
            <p className="mt-1">
              This is a preview of the app. There is no sign-in, cards you add
              are saved in this browser only, and price lookups are off.
            </p>
          ) : (
            <p className="mt-1">
              No database is connected, so there is no sign-in and your cards
              are saved in this browser only. Add Supabase keys to{" "}
              <code>.env.local</code> to sync across devices.
            </p>
          )}
        </div>
      ) : (
        <SignedInAs />
      )}

      <FolderList />

      <footer className="mt-auto flex flex-col items-center gap-3 pt-12">
        {!isLocalMode && <DeleteAccountButton />}
        <Link href="/privacy" className="text-[13px] text-muted underline">
          Privacy policy
        </Link>
      </footer>
    </main>
  );
}
