"use client";

import { ErrorScreen } from "@/components/ErrorScreen";

export default function ErrorPage({ error }: { error: Error }) {
  return <ErrorScreen error={error} />;
}
