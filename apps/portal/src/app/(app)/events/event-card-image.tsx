"use client";

import { CalendarDays } from "lucide-react";
import * as React from "react";

export function EventBannerImage({
  src,
  alt,
  fallbackLabel,
}: {
  src: string | null;
  alt: string;
  fallbackLabel: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div className="bg-muted/60 text-muted-foreground flex h-44 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center md:h-full md:min-h-40">
        <CalendarDays className="size-7 opacity-70" aria-hidden />
        <span className="text-xs font-medium capitalize">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <div className="bg-muted relative h-44 w-full overflow-hidden rounded-lg border md:h-full md:min-h-40">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
