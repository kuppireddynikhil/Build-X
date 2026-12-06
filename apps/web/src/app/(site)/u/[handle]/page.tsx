import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  initials,
  Skeleton,
} from "@buildx/ui/components/misc";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMaker } from "@/lib/data";

type Params = Promise<{ handle: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { handle } = await params;
  const maker = await getMaker(handle);
  if (!maker) return { title: "Maker not found" };
  return {
    title: maker.profile.full_name ?? handle,
    description: maker.profile.bio ?? `Projects by ${maker.profile.full_name} on BuildX`,
    alternates: { canonical: `/u/${handle}` },
  };
}

async function Maker({ params }: { params: Params }) {
  const { handle } = await params;
  const maker = await getMaker(handle);
  if (!maker) notFound();
  const { profile, projects } = maker;

  return (
    <>
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Avatar className="size-20">
          {profile.avatar_url ? <AvatarImage src={profile.avatar_url} alt="" /> : null}
          <AvatarFallback className="text-xl">{initials(profile.full_name)}</AvatarFallback>
        </Avatar>
        <div className="space-y-1">
          <h1 className="text-headline font-semibold">{profile.full_name}</h1>
          <p className="text-muted-foreground">@{profile.handle}</p>
          {profile.bio ? <p className="max-w-xl">{profile.bio}</p> : null}
          <div className="flex gap-4 pt-1 text-sm">
            {profile.github_url ? (
              <a
                href={profile.github_url}
                rel="me noopener noreferrer"
                target="_blank"
                className="underline"
              >
                GitHub
              </a>
            ) : null}
            {profile.linkedin_url ? (
              <a
                href={profile.linkedin_url}
                rel="me noopener noreferrer"
                target="_blank"
                className="underline"
              >
                LinkedIn
              </a>
            ) : null}
            {profile.portfolio_url ? (
              <a
                href={profile.portfolio_url}
                rel="me noopener noreferrer"
                target="_blank"
                className="underline"
              >
                Portfolio
              </a>
            ) : null}
          </div>
        </div>
      </header>
      <section className="mt-12 space-y-4" aria-labelledby="maker-projects">
        <h2 id="maker-projects" className="text-title font-semibold">
          Projects
        </h2>
        {projects.length ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {projects.map((p) => (
              <li key={p.slug} className="rounded-xl border p-5">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/projects/${p.slug}`} className="font-semibold hover:underline">
                    {p.title}
                  </Link>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-muted-foreground mt-1 text-sm">{p.tagline}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">No published projects yet.</p>
        )}
      </section>
      {/* TODO(web): badges + certificates (verify links) + "export as PDF" — tracked in issue "web: maker portfolio" */}
    </>
  );
}

export default function MakerPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
        <Maker params={params} />
      </Suspense>
    </div>
  );
}
