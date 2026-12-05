import type { ShowcaseCard } from "@buildx/db/queries/projects";
import { Badge } from "@buildx/ui/components/badge";
import { ArrowUp, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function ProjectCard({
  project,
  priority = false,
}: {
  project: ShowcaseCard;
  priority?: boolean;
}) {
  return (
    <article className="group bg-card shadow-card hover:shadow-overlay relative flex flex-col overflow-hidden rounded-xl border transition-shadow">
      <div className="from-brand/90 to-accent-brand/70 relative aspect-[16/9] bg-gradient-to-br">
        {project.cover_url ? (
          <Image
            src={project.cover_url}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
            priority={priority}
          />
        ) : (
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center text-4xl font-bold text-white/90"
          >
            {project.title.slice(0, 1)}
          </span>
        )}
        {project.status === "featured" ? (
          <Badge className="bg-background/90 text-foreground absolute top-3 left-3 gap-1">
            <Star className="fill-warning text-warning" /> Featured
          </Badge>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="space-y-1">
          <h3 className="font-semibold tracking-tight">
            <Link
              href={`/projects/${project.slug}`}
              className="after:absolute after:inset-0 focus-visible:outline-none"
            >
              {project.title}
            </Link>
          </h3>
          <p className="text-muted-foreground line-clamp-2 text-sm">{project.tagline}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-1.5">
          {project.department ? <Badge variant="secondary">{project.department.code}</Badge> : null}
          {project.techs.slice(0, 3).map((t) => (
            <Badge key={t} variant="outline">
              {t}
            </Badge>
          ))}
          <span className="text-muted-foreground ml-auto inline-flex items-center gap-1 text-xs tabular-nums">
            <ArrowUp className="size-3" aria-hidden />
            <span className="sr-only">Upvotes:</span>
            {project.upvote_count}
          </span>
        </div>
      </div>
    </article>
  );
}
