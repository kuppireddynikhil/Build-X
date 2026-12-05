import { can, requirePermission } from "@buildx/auth/server";
import { getProjectById, getStatusHistory } from "@buildx/db/queries/projects";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { StatusBadge, statusLabel } from "@buildx/ui/blocks/status-badge";
import { Timeline } from "@buildx/ui/blocks/timeline";
import { Badge } from "@buildx/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@buildx/ui/components/card";
import { formatDateTime } from "@buildx/utils";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublishControls, ReviewForm, StartReviewButton } from "./review-panel";

export const metadata: Metadata = { title: "Review project" };

export default async function ApprovalDetailPage({ params }: PageProps<"/approvals/[id]">) {
  const { id } = await params;
  const access = await requirePermission("projects:review");
  const supabase = await createClient();
  const project = await getProjectById(supabase, id).catch(() => null);
  if (!project) notFound();
  const scope = { departmentId: project.department_id };

  const [history, { data: reviews }, { data: rubric }] = await Promise.all([
    getStatusHistory(supabase, id),
    supabase
      .from("project_reviews")
      .select("id, decision, feedback, total_score, reviewer_id, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("review_rubrics")
      .select("criteria")
      .eq("is_active", true)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const criteria = (rubric?.criteria ?? []) as {
    key: string;
    label: string;
    max: number;
    weight: number;
  }[];
  const links = [
    { label: "Repository", href: project.repo_url },
    { label: "Live demo", href: project.demo_url },
    { label: "Video", href: project.video_url },
  ].filter((l): l is { label: string; href: string } => !!l.href);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={project.title}
        description={project.tagline}
        breadcrumbs={[{ label: "Approvals", href: "/approvals" }, { label: project.title }]}
        actions={<StatusBadge status={project.status} />}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Submission</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground">Department</dt>
                  <dd>{project.department?.code ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Kind</dt>
                  <dd className="capitalize">{project.kind}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Submitted</dt>
                  <dd>{project.submitted_at ? formatDateTime(project.submitted_at) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Team</dt>
                  <dd>{project.members.map((m) => m.name).join(", ")}</dd>
                </div>
              </dl>
              {links.length ? (
                <div className="flex flex-wrap gap-3">
                  {links.map((l) => (
                    <a
                      key={l.label}
                      href={l.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 underline"
                    >
                      {l.label} <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  ))}
                </div>
              ) : null}
              {project.techs.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {project.techs.map((t) => (
                    <Badge key={t} variant="secondary">
                      {t}
                    </Badge>
                  ))}
                </div>
              ) : null}
              {(["problem", "solution", "impact"] as const).map((k) =>
                project[k] ? (
                  <section key={k}>
                    <h3 className="mb-1 font-medium capitalize">{k}</h3>
                    <p className="text-muted-foreground whitespace-pre-line">{project[k]}</p>
                  </section>
                ) : null,
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline
                items={history.map((h) => ({
                  id: h.id,
                  title: statusLabel(h.to_status),
                  description: h.note ?? undefined,
                  at: h.created_at,
                }))}
              />
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          {project.status === "submitted" ? <StartReviewButton projectId={project.id} /> : null}
          {project.status === "under_review" ? (
            <ReviewForm
              projectId={project.id}
              criteria={criteria}
              canApprove={can(access, "projects:approve", scope)}
            />
          ) : null}
          {(project.status === "approved" || project.status === "published") &&
          can(access, "projects:publish", scope) ? (
            <PublishControls projectId={project.id} status={project.status} />
          ) : null}
          <Card>
            <CardHeader>
              <CardTitle>Previous reviews</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              {reviews?.length ? (
                reviews.map((r) => (
                  <div key={r.id} className="rounded-md border p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium capitalize">{r.decision.replace("_", " ")}</span>
                      <span className="text-muted-foreground">{r.total_score ?? "—"}/100</span>
                    </div>
                    {r.feedback ? (
                      <p className="text-muted-foreground mt-1 whitespace-pre-line">{r.feedback}</p>
                    ) : null}
                    <p className="text-muted-foreground mt-1 text-xs">
                      {formatDateTime(r.created_at)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground">No reviews yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
