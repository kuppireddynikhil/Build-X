import { requireAccess } from "@buildx/auth/server";
import { getProjectById, getStatusHistory } from "@buildx/db/queries/projects";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { StatusBadge, statusLabel } from "@buildx/ui/blocks/status-badge";
import { Timeline, UserAvatarStack } from "@buildx/ui/blocks/timeline";
import { Badge } from "@buildx/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@buildx/ui/components/card";
import { PROJECT_TRANSITIONS } from "@buildx/validators";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MediaUpload } from "./media-upload";
import { SubmitProjectButton } from "./submit-button";

export async function generateMetadata({ params }: PageProps<"/projects/[id]">): Promise<Metadata> {
  const { id } = await params;
  const project = await getProjectById(await createClient(), id).catch(() => null);

  return { title: project?.title ?? "Project" };
}

const TONE: Record<string, "default" | "success" | "warning" | "danger" | "info"> = {
  submitted: "info",
  under_review: "info",
  revision_required: "warning",
  approved: "success",
  published: "success",
  featured: "success",
  rejected: "danger",
};

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;

  const access = await requireAccess();
  const supabase = await createClient();

  const project = await getProjectById(supabase, id).catch(() => null);

  if (!project) notFound();

  const [history, { data: reviews }] = await Promise.all([
    getStatusHistory(supabase, id),
    supabase
      .from("project_reviews")
      .select("id, decision, feedback, required_changes, total_score, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  const latestReview = reviews?.[0];

  const isMember = project.members.some((m) => m.id === access.userId);

  const canSubmit = isMember && PROJECT_TRANSITIONS[project.status].includes("submitted");

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://buildxsvce.me";

  return (
    <div className="grid gap-6">
      <PageHeader
        title={project.title}
        description={project.tagline}
        breadcrumbs={[{ label: "My projects", href: "/projects" }, { label: project.title }]}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={project.status} />

            {canSubmit ? (
              <SubmitProjectButton
                projectId={project.id}
                resubmit={project.status === "revision_required"}
              />
            ) : null}

            {project.status === "published" || project.status === "featured" ? (
              <a
                className="inline-flex items-center gap-1 text-sm underline"
                href={`${siteUrl}/projects/${project.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                View live <ExternalLink className="size-3.5" aria-hidden />
              </a>
            ) : null}
          </div>
        }
      />

      {isMember ? <MediaUpload projectId={project.id} /> : null}

      {project.status === "revision_required" && latestReview ? (
        <Card className="border-warning/50 bg-warning/5">
          <CardHeader>
            <CardTitle>Changes requested</CardTitle>
          </CardHeader>

          <CardContent className="grid gap-3 text-sm">
            {latestReview.feedback ? (
              <p className="whitespace-pre-line">{latestReview.feedback}</p>
            ) : null}

            {Array.isArray(latestReview.required_changes) &&
            latestReview.required_changes.length ? (
              <ul className="list-disc pl-5">
                {(latestReview.required_changes as string[]).map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid gap-6 lg:col-span-2">
          {(["problem", "solution", "impact"] as const).map((k) =>
            project[k] ? (
              <Card key={k}>
                <CardHeader>
                  <CardTitle className="capitalize">{k}</CardTitle>
                </CardHeader>

                <CardContent className="text-sm whitespace-pre-line">{project[k]}</CardContent>
              </Card>
            ) : null,
          )}
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Team</CardTitle>
            </CardHeader>

            <CardContent className="grid gap-3 text-sm">
              <UserAvatarStack
                users={project.members.map((m) => ({
                  id: m.id,
                  name: m.name,
                  avatarUrl: m.avatarUrl,
                }))}
              />

              <ul className="grid gap-1">
                {project.members.map((m) => (
                  <li key={m.id} className="flex justify-between">
                    <span>{m.name}</span>
                    <span className="text-muted-foreground capitalize">{m.role}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {project.techs.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Stack</CardTitle>
              </CardHeader>

              <CardContent className="flex flex-wrap gap-1.5">
                {project.techs.map((t) => (
                  <Badge key={t} variant="secondary">
                    {t}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Status history</CardTitle>
            </CardHeader>

            <CardContent>
              <Timeline
                items={history.map((h) => ({
                  id: h.id,
                  title: statusLabel(h.to_status),
                  description: h.note ?? undefined,
                  at: h.created_at,
                  tone: TONE[h.to_status] ?? "default",
                }))}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
