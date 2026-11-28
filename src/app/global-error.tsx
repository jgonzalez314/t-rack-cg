"use client";

import { ErrorScreen } from "@/components/ErrorScreen";
import "./globals.css";

// Replaces the whole page when even the layout fails to load.
export default function GlobalError({ error }: { error: Error }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ErrorScreen error={error} />
      </body>
    </html>
  );
}
