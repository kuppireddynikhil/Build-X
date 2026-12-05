"use server";

import { assertCan, permissionActionClient } from "@buildx/auth/actions";
import { audit, can } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import type { ProjectStatus } from "@buildx/db/types";
import { AppError } from "@buildx/utils";
import { publishProjectSchema, reviewProjectSchema } from "@buildx/validators";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { revalidateSite } from "@/lib/revalidate-site";

async function loadProject(projectId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id, slug, status, department_id")
    .eq("id", projectId)
    .maybeSingle();
  if (!data) throw new AppError("NOT_FOUND", "Project not found.");
  return { supabase, project: data };
}

async function transition(
  supabase: Awaited<ReturnType<typeof createClient>>,
  projectId: string,
  to: ProjectStatus,
  note?: string,
) {
  const { error } = await supabase.rpc("transition_project_status", {
    p_project_id: projectId,
    p_to: to,
    p_note: note ?? null,
  });
  if (error) throw new AppError(error.code === "42501" ? "FORBIDDEN" : "VALIDATION", error.message);
}

/** Reviewer picks up a submission: submitted → under_review and assigns themselves. */
export const startReviewAction = permissionActionClient("projects:review")
  .metadata({ actionName: "approvals.startReview" })
  .inputSchema(z.object({ projectId: z.uuid() }))
  .action(async ({ parsedInput, ctx: { access } }) => {
    const { supabase, project } = await loadProject(parsedInput.projectId);
    assertCan(access, "projects:review", { departmentId: project.department_id });
    await transition(supabase, project.id, "under_review");
    await supabase
      .from("projects")
      .update({ assigned_reviewer_id: access.userId })
      .eq("id", project.id);
    await audit({
      access,
      action: "project.review_started",
      entityType: "project",
      entityId: project.id,
    });
    revalidatePath(`/approvals/${project.id}`);
  });

/**
 * Submit a rubric review. Request-revision needs projects:review; approve/reject need projects:approve.
 * Reviewers without approve rights record a recommendation and the project stays under review.
 */
export const submitReviewAction = permissionActionClient("projects:review")
  .metadata({ actionName: "approvals.review" })
  .inputSchema(reviewProjectSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const { supabase, project } = await loadProject(input.projectId);
    assertCan(access, "projects:review", { departmentId: project.department_id });
    if (project.status !== "under_review")
      throw new AppError("CONFLICT", "Start the review before submitting a decision.");

    const { data: rubric } = await supabase
      .from("review_rubrics")
      .select("id, criteria")
      .eq("is_active", true)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!rubric) throw new AppError("INTERNAL", "No active review rubric is configured.");
    const criteria = rubric.criteria as { key: string; weight: number; max: number }[];
    const scores = new Map(input.scores.map((s) => [s.criterionKey, s.score]));
    const missing = criteria.filter((c) => !scores.has(c.key));
    if (missing.length)
      throw new AppError(
        "VALIDATION",
        `Score every criterion (missing: ${missing.map((m) => m.key).join(", ")}).`,
      );
    const total = Math.round(
      criteria.reduce((sum, c) => sum + ((scores.get(c.key) ?? 0) / c.max) * c.weight * 100, 0),
    );

    const { data: review, error } = await supabase
      .from("project_reviews")
      .insert({
        project_id: project.id,
        reviewer_id: access.userId,
        rubric_id: rubric.id,
        decision: input.decision,
        feedback: input.feedback ?? null,
        required_changes: input.requiredChanges,
        total_score: total,
      })
      .select("id")
      .single();
    if (error) throw error;
    const { error: scoreError } = await supabase.from("review_scores").insert(
      input.scores.map((s) => ({
        review_id: review.id,
        criterion_key: s.criterionKey,
        score: s.score,
      })),
    );
    if (scoreError) throw scoreError;

    let finalized = true;
    const note = input.feedback?.slice(0, 500);
    if (input.decision === "request_revision") {
      await transition(supabase, project.id, "revision_required", note);
    } else if (can(access, "projects:approve", { departmentId: project.department_id })) {
      await transition(
        supabase,
        project.id,
        input.decision === "approve" ? "approved" : "rejected",
        note,
      );
    } else {
      finalized = false;
    }

    await audit({
      access,
      action: "project.reviewed",
      entityType: "project",
      entityId: project.id,
      after: { decision: input.decision, total, finalized },
    });
    revalidatePath(`/approvals/${project.id}`);
    revalidatePath("/approvals");
    return { finalized, total };
  });

/** approved → published (optionally featured). Revalidates the public site. */
export const publishProjectAction = permissionActionClient("projects:publish")
  .metadata({ actionName: "approvals.publish" })
  .inputSchema(publishProjectSchema)
  .action(async ({ parsedInput, ctx: { access } }) => {
    const { supabase, project } = await loadProject(parsedInput.projectId);
    assertCan(access, "projects:publish", { departmentId: project.department_id });
    if (project.status === "approved") await transition(supabase, project.id, "published");
    if (parsedInput.featured) await transition(supabase, project.id, "featured");
    await audit({
      access,
      action: "project.published",
      entityType: "project",
      entityId: project.id,
      after: { featured: parsedInput.featured },
    });
    await revalidateSite(["projects", `project:${project.slug}`, "stats"]);
    revalidatePath(`/approvals/${project.id}`);
  });
