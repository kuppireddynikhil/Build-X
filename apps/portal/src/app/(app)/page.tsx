import { requireAccess } from "@buildx/auth/server";
import { listMyProjects, listShowcaseProjects } from "@buildx/db/queries/projects";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { StatCard } from "@buildx/ui/blocks/stat-card";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import { Button } from "@buildx/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@buildx/ui/components/card";
import { formatDateTime, timeAgo } from "@buildx/utils";
import { Award, FilePlus2, FolderKanban, Rocket, FolderOpen, Layers } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const access = await requireAccess();
  const supabase = await createClient();

  const [projects, showcase, { count: certCount }, { data: events }, { data: profile }] =
    await Promise.all([
      listMyProjects(supabase, access.userId),

      listShowcaseProjects(supabase, {
        sort: "trending",
        perPage: 5,
      }),

      supabase
        .from("certificates")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", access.userId),

      supabase
        .from("events")
        .select("slug, title, starts_at")
        .eq("status", "published")
        .gte("starts_at", new Date().toISOString())
        .order("starts_at")
        .limit(3),

      supabase.from("profiles").select("full_name").eq("id", access.userId).maybeSingle(),
    ]);

  const live = projects.filter((p) => p.status === "published" || p.status === "featured").length;

  const inReview = projects.filter((p) => ["submitted", "under_review"].includes(p.status)).length;

  const needsAction = projects.filter(
    (p) => p.status === "revision_required" || p.status === "draft",
  );

  const firstName = profile?.full_name?.split(" ")[0] ?? "maker";

  // Explore categories from available showcase projects
  const categoryMap = new Map<string, { name: string; count: number }>();

  showcase.items.forEach((project) => {
    const code = project.department_code ?? "other";
    const name = project.department_name ?? "Other";

    const existing = categoryMap.get(code);

    if (existing) {
      existing.count += 1;
    } else {
      categoryMap.set(code, { name, count: 1 });
    }
  });

  const categories = Array.from(categoryMap.entries());

  return (
    <div className="grid gap-6">
      {/* Welcome Header */}
      <PageHeader
        title={`Hi ${firstName} 👋`}
        description="Here's what's happening with your projects."
        actions={
          <Button asChild>
            <Link href="/projects/new">
              <FilePlus2 className="size-4" aria-hidden />
              New project
            </Link>
          </Button>
        }
      />

      {/* Dashboard Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Projects" value={projects.length} icon={FolderKanban} />

        <StatCard label="In review" value={inReview} icon={FolderKanban} />

        <StatCard label="Live on showcase" value={live} icon={Rocket} />

        <StatCard label="Certificates" value={certCount ?? 0} icon={Award} />
      </div>

      {/* Needs Attention and Upcoming Events */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Needs your attention</CardTitle>
          </CardHeader>

          <CardContent>
            {needsAction.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nothing pending. Nice work.</p>
            ) : (
              <ul className="divide-y">
                {needsAction.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:underline"
                    >
                      <span className="truncate">{p.title}</span>

                      <span className="text-muted-foreground flex shrink-0 items-center gap-2 text-xs">
                        {timeAgo(p.updated_at)}
                        <StatusBadge status={p.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming events</CardTitle>
          </CardHeader>

          <CardContent>
            {events?.length ? (
              <ul className="grid gap-3 text-sm">
                {events.map((e) => (
                  <li key={e.slug}>
                    <Link href="/events" className="font-medium hover:underline">
                      {e.title}
                    </Link>

                    <p className="text-muted-foreground text-xs">{formatDateTime(e.starts_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">No upcoming events.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Featured and Verified Projects */}
      <section className="grid gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Featured & Verified Projects</h2>

            <p className="text-muted-foreground mt-1 text-sm">
              Discover projects created by BuildX students.
            </p>
          </div>
        </div>

        {showcase.items.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <FolderOpen className="text-muted-foreground mx-auto mb-3 size-8" />

              <p className="font-medium">No showcase projects available yet.</p>

              <p className="text-muted-foreground mt-1 text-sm">
                Published projects will appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {showcase.items.map((project) => (
              <Card key={project.id} className="overflow-hidden">
                {project.cover_url ? (
                  <div className="h-40 overflow-hidden">
                    {/* Project cover image */}
                    <img
                      src={project.cover_url}
                      alt={project.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="bg-muted flex h-40 items-center justify-center">
                    <Rocket className="text-muted-foreground size-10" />
                  </div>
                )}

                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{project.title}</CardTitle>

                    <StatusBadge status={project.status} />
                  </div>

                  <p className="text-muted-foreground line-clamp-2 text-sm">{project.tagline}</p>
                </CardHeader>

                <CardContent>
                  {project.department_name ? (
                    <p className="text-muted-foreground text-xs">{project.department_name}</p>
                  ) : null}

                  {project.techs?.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {project.techs.slice(0, 3).map((tech) => (
                        <span key={tech} className="bg-muted rounded-full px-2 py-1 text-xs">
                          {tech}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Explore by Category */}
      <section className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold">Explore by Category</h2>

          <p className="text-muted-foreground mt-1 text-sm">
            Explore project categories across departments.
          </p>
        </div>

        {categories.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-center">
              <p className="text-muted-foreground text-sm">
                Categories will appear when showcase projects are published.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map(([code, category]) => (
              <Card key={code}>
                <CardContent className="flex items-center gap-3 p-5">
                  <div className="bg-muted rounded-lg p-3">
                    <Layers className="size-5" />
                  </div>

                  <div>
                    <p className="font-medium">{category.name}</p>

                    <p className="text-muted-foreground text-xs">
                      {category.count} {category.count === 1 ? "project" : "projects"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
