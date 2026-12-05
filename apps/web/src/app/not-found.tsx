import { Button } from "@buildx/ui/components/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-muted-foreground font-mono text-sm">404</p>
      <h1 className="text-headline font-semibold">We couldn&apos;t find that page</h1>
      <p className="text-muted-foreground">
        The project may be unpublished, or the link may be mistyped.
      </p>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/explore">Explore projects</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Home</Link>
        </Button>
      </div>
    </main>
  );
}
