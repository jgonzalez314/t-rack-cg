"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** "Signed in as ..." with the account's email, read from the saved session. */
export function SignedInAs() {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => setEmail(data.session?.user.email ?? null));
  }, []);
  return (
    <p className="min-h-5 text-sm text-muted">
      {email && (
        <>
          Signed in as <span className="font-medium">{email}</span>.
        </>
      )}
    </p>
  );
}
