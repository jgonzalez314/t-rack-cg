import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy policy · T-rack-CG" };

// Apple asks for a privacy policy link in the app and on the App Store
// listing. This page is public, so the listing can link to the website's copy.
const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-4 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 text-[15px] leading-relaxed">
      <Link href="/" className="text-[15px] font-medium text-accent">
        ‹ Back
      </Link>
      <h1 className="text-[28px] font-bold tracking-tight">Privacy policy</h1>
      <p className="text-sm text-muted">Last updated December 6, 2026</p>

      <h2 className="mt-2 text-lg font-semibold">What T-rack-CG keeps</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Your account: your email address and a password. The password is
          stored only as a secure hash by our sign-in provider, Supabase.
        </li>
        <li>
          Your collection: the folders, cards, purchases, sales and tags you
          enter. They are saved on your device and synced to our database
          (Supabase or Amazon Web Services) so they show up on your other
          devices.
        </li>
      </ul>

      <h2 className="mt-2 text-lg font-semibold">How it is used</h2>
      <p>
        Only to run the app: signing you in, syncing your collection and showing
        suggested prices. To look up a price, the card&apos;s name and number
        (nothing about you) are sent to the Pokemon TCG API. There are no ads,
        no tracking and no analytics, and your data is never sold or shared for
        marketing.
      </p>

      <h2 className="mt-2 text-lg font-semibold">Deleting your data</h2>
      <p>
        Tap <strong>Delete my account</strong> at the bottom of the home screen.
        Your account and everything in your collection are deleted from our
        servers and from that device right away.
      </p>

      <h2 className="mt-2 text-lg font-semibold">Contact</h2>
      <p>
        Questions about your data?{" "}
        {contact ? (
          <>
            Email <a href={`mailto:${contact}`}>{contact}</a>.
          </>
        ) : (
          "Contact us through the app's App Store page."
        )}
      </p>
    </main>
  );
}
