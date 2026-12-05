"use client";

import { ErrorState } from "@buildx/ui/blocks/states";
import { Button } from "@buildx/ui/components/button";
import { useEffect } from "react";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // TODO(platform): forward to Sentry once the DSN is provisioned.
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <ErrorState digest={error.digest} action={<Button onClick={reset}>Try again</Button>} />
    </main>
  );
}
