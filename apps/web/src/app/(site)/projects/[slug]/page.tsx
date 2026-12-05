import { Badge } from "@buildx/ui/components/badge";
import { buttonVariants } from "@buildx/ui/components/button";
import { Skeleton } from "@buildx/ui/components/misc";
import { UserAvatarStack } from "@buildx/ui/blocks/timeline";
import { formatDate } from "@buildx/utils";
import { ArrowUp, ExternalLink, GitBranch, PlayCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProject } from "@/lib/data";
import { siteConfig } from "@/lib/site";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return { title: "Project not found" };
  const title = project.seo_title ?? project.title;
  const description = project.seo_description ?? project.tagline;
  return {
    title,
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: { type: "article", title, description, url: `/projects/${project.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

function Block({ title, children }: { title: string; children?: string | null }) {
  if (!children) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-title font-semibold">{title}</h2>
      <p className="text-muted-foreground leading-7 whitespace-pre-line">{children}</p>
    </section>
  );
}

async function ProjectView({ params }: { params: Params }) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: project.title,
    description: project.tagline,
    url: `${siteConfig.url}/projects/${project.slug}`,
    applicationCategory: "Project",
    datePublished: project.published_at ?? undefined,
    author: project.members.map((m) => ({
      "@type": "Person",
      name: m.name,
      url: m.handle ? `${siteConfig.url}/u/${m.handle}` : undefined,
    })),
    sourceOrganization: {
      "@type": "CollegeOrUniversity",
      name: "Sri Venkateswara College of Engineering",
    },
    keywords: project.techs.join(", "),
  };

  return (
    <article className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <nav aria-label="Breadcrumb" className="text-muted-foreground mb-6 text-sm">
        <Link href="/explore" className="hover:text-foreground">
          Explore
        </Link>{" "}
        / <span className="text-foreground">{project.title}</span>
      </nav>

      <header className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {project.department ? <Badge variant="secondary">{project.department.name}</Badge> : null}
          {project.status === "featured" ? <Badge>Featured</Badge> : null}
          {project.tags.map((t) => (
            <Badge key={t.slug} variant={t.kind === "award" ? "warning" : "outline"}>
              {t.name}
            </Badge>
          ))}
        </div>
        <h1 className="text-headline font-semibold sm:text-5xl">{project.title}</h1>
        <p className="text-muted-foreground max-w-3xl text-lg">{project.tagline}</p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {project.demo_url ? (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants()}
            >
              <ExternalLink /> Live demo
            </a>
          ) : null}
          {project.repo_url ? (
            <a
              href={project.repo_url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              <GitBranch /> Source
            </a>
          ) : null}
          {project.video_url ? (
            <a
              href={project.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              <PlayCircle /> Video
            </a>
          ) : null}
          <a
            href={`${siteConfig.appUrl}/projects/${project.id}/upvote`}
            className={buttonVariants({ variant: "ghost" })}
            aria-label={`Upvote ${project.title} (${project.upvote_count} upvotes)`}
          >
            <ArrowUp /> {project.upvote_count}
          </a>
        </div>
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_280px]">
        <div className="space-y-10">
          <Block title="The problem">{project.problem}</Block>
          <Block title="The solution">{project.solution}</Block>
          <Block title="Impact">{project.impact}</Block>
        </div>
        <aside className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Team</h2>
            <UserAvatarStack
              users={project.members.map((m) => ({
                id: m.id,
                name: m.name,
                avatarUrl: m.avatarUrl,
              }))}
            />
            <ul className="space-y-1 text-sm">
              {project.members.map((m) => (
                <li key={m.id}>
                  {m.handle ? (
                    <Link href={`/u/${m.handle}`} className="hover:underline">
                      {m.name}
                    </Link>
                  ) : (
                    m.name
                  )}
                  {m.role === "lead" ? (
                    <span className="text-muted-foreground"> · lead</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
          {project.techs.length ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold">Built with</h2>
              <div className="flex flex-wrap gap-1.5">
                {project.techs.map((t) => (
                  <Badge key={t} variant="outline">
                    {t}
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}
          {project.published_at ? (
            <p className="text-muted-foreground text-sm">
              Published {formatDate(project.published_at, "long")}
            </p>
          ) : null}
          {/* TODO(web): related projects + share buttons — tracked in issue "web: project detail extras" */}
        </aside>
      </div>
    </article>
  );
}

export default function ProjectPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-14 sm:px-6" aria-busy="true">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="mt-10 h-64 w-full" />
        </div>
      }
    >
      <ProjectView params={params} />
    </Suspense>
  );
}
