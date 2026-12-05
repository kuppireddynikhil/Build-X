import type { ShowcaseSort } from "@buildx/db/queries/projects";
import { buttonVariants } from "@buildx/ui/components/button";
import { Skeleton } from "@buildx/ui/components/misc";
import { EmptyState } from "@buildx/ui/blocks/states";
import { cn } from "@buildx/ui/lib/utils";
import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProjectCard } from "@/components/project-card";
import { getDepartments, searchShowcase } from "@/lib/data";
import { ExploreFilters } from "./filters";

export const metadata: Metadata = {
  title: "Explore projects",
  description: "Search and filter every published BuildX project by department, stack and more.",
  alternates: { canonical: "/explore" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const sort = (
    ["trending", "newest", "upvoted"].includes(one(sp.sort) ?? "") ? one(sp.sort) : "newest"
  ) as ShowcaseSort;
  const page = Math.max(1, Number(one(sp.page) ?? 1) || 1);
  const departments = one(sp.department)?.split(",").filter(Boolean);
  const q = one(sp.q)?.trim() || undefined;
  const result = await searchShowcase({ q, departments, sort, page });
  const pages = Math.max(1, Math.ceil(result.total / result.perPage));

  if (!result.items.length) {
    return (
      <EmptyState
        icon={SearchX}
        title="No projects match your filters"
        description="Try a different search term or clear the department filter."
        action={
          <Link href="/explore" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Clear filters
          </Link>
        }
      />
    );
  }

  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp))
      if (typeof v === "string" && k !== "page") params.set(k, v);
    params.set("page", String(n));
    return `/explore?${params.toString()}`;
  };

  return (
    <>
      <p className="text-muted-foreground mb-4 text-sm" aria-live="polite">
        {result.total} project{result.total === 1 ? "" : "s"}
      </p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {result.items.map((p, i) => (
          <ProjectCard key={p.id} project={p} priority={i < 3} />
        ))}
      </div>
      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
          <Link
            aria-disabled={page <= 1}
            href={pageHref(Math.max(1, page - 1))}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              page <= 1 && "pointer-events-none opacity-50",
            )}
          >
            Previous
          </Link>
          <span className="text-muted-foreground text-sm tabular-nums">
            Page {page} of {pages}
          </span>
          <Link
            aria-disabled={page >= pages}
            href={pageHref(Math.min(pages, page + 1))}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              page >= pages && "pointer-events-none opacity-50",
            )}
          >
            Next
          </Link>
        </nav>
      ) : null}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading projects"
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
      ))}
    </div>
  );
}

export default async function ExplorePage({ searchParams }: { searchParams: SearchParams }) {
  const departments = await getDepartments();
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <header className="mb-8 space-y-2">
        <h1 className="text-headline font-semibold">Explore projects</h1>
        <p className="text-muted-foreground">
          Everything SVCE students have shipped — searchable and shareable.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="mb-8 h-9 w-full" />}>
        <ExploreFilters departments={departments} />
      </Suspense>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
