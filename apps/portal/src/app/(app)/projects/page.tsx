import { requireAccess } from "@buildx/auth/server";
import { listMyProjects } from "@buildx/db/queries/projects";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { EmptyState } from "@buildx/ui/blocks/states";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import { Button } from "@buildx/ui/components/button";
import { timeAgo } from "@buildx/utils";
import { FilePlus2, FolderKanban, Clock, Rocket, AlertCircle, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "My projects" };

export default async function ProjectsPage() {
  const access = await requireAccess();
  const projects = await listMyProjects(await createClient(), access.userId);

  const draftProjects = projects.filter((p) => p.status === "draft");

  const reviewProjects = projects.filter((p) => ["submitted", "under_review"].includes(p.status));

  const publishedProjects = projects.filter((p) => ["published", "featured"].includes(p.status));

  const revisionProjects = projects.filter((p) => p.status === "revision_required");

  const otherProjects = projects.filter(
    (p) =>
      ![
        "draft",
        "submitted",
        "under_review",
        "published",
        "featured",
        "revision_required",
      ].includes(p.status),
  );

  const sections = [
    {
      title: "Draft Projects",
      description: "Projects you are still working on.",
      items: draftProjects,
      icon: FileText,
    },
    {
      title: "Under Review",
      description: "Projects submitted for approval.",
      items: reviewProjects,
      icon: Clock,
    },
    {
      title: "Published Projects",
      description: "Projects live on the BuildX showcase.",
      items: publishedProjects,
      icon: Rocket,
    },
    {
      title: "Revision Required",
      description: "Projects that need changes before approval.",
      items: revisionProjects,
      icon: AlertCircle,
    },
    {
      title: "Other Projects",
      description: "Projects with other statuses.",
      items: otherProjects,
      icon: FolderKanban,
    },
  ];

  return (
    <div className="grid gap-6">
      <PageHeader
        title="My projects"
        description="Manage your drafts, submissions and published work."
        actions={
          <Button asChild>
            <Link href="/projects/new">
              <FilePlus2 className="size-4" aria-hidden />
              New project
            </Link>
          </Button>
        }
      />

      {/* Project Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-card shadow-card rounded-xl border p-5">
          <p className="text-muted-foreground text-sm">Total Projects</p>
          <p className="mt-2 text-3xl font-bold">{projects.length}</p>
        </div>

        <div className="bg-card shadow-card rounded-xl border p-5">
          <p className="text-muted-foreground text-sm">Drafts</p>
          <p className="mt-2 text-3xl font-bold">{draftProjects.length}</p>
        </div>

        <div className="bg-card shadow-card rounded-xl border p-5">
          <p className="text-muted-foreground text-sm">Under Review</p>
          <p className="mt-2 text-3xl font-bold">{reviewProjects.length}</p>
        </div>

        <div className="bg-card shadow-card rounded-xl border p-5">
          <p className="text-muted-foreground text-sm">Published</p>
          <p className="mt-2 text-3xl font-bold">{publishedProjects.length}</p>
        </div>
      </div>

      {/* Empty State */}
      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Start a draft — you can keep editing until you submit it for review."
          action={
            <Button asChild>
              <Link href="/projects/new">Create your first project</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6">
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <section key={section.title} className="grid gap-3">
                <div className="flex items-center gap-3">
                  <div className="bg-muted rounded-lg p-2">
                    <Icon className="size-5" />
                  </div>

                  <div>
                    <h2 className="font-semibold">
                      {section.title} ({section.items.length})
                    </h2>

                    <p className="text-muted-foreground text-xs">{section.description}</p>
                  </div>
                </div>

                {section.items.length === 0 ? (
                  <div className="bg-card text-muted-foreground rounded-xl border border-dashed p-5 text-center text-sm">
                    No projects in this section.
                  </div>
                ) : (
                  <ul className="grid gap-3">
                    {section.items.map((p) => (
                      <li key={p.id}>
                        <Link
                          href={`/projects/${p.id}`}
                          className="bg-card shadow-card hover:border-primary/50 flex flex-col gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">{p.title}</p>

                            <p className="text-muted-foreground mt-1 truncate text-sm">
                              {p.tagline}
                            </p>
                          </div>

                          <div className="text-muted-foreground flex shrink-0 items-center gap-3 text-xs">
                            <span>Updated {timeAgo(p.updated_at)}</span>

                            <StatusBadge status={p.status} />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
