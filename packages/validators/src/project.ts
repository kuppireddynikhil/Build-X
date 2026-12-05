import { z } from "zod";
import { optionalUrl, uuid } from "./common";
import { PROJECT_KINDS, REVIEW_DECISIONS } from "./enums";

export const projectBasicsSchema = z.object({
  title: z.string().trim().min(3, "Title is too short").max(100),
  tagline: z.string().trim().min(10, "Add a one-line pitch").max(160),
  problem: z.string().trim().max(4000).optional(),
  solution: z.string().trim().max(4000).optional(),
  impact: z.string().trim().max(4000).optional(),
  departmentId: uuid,
  kind: z.enum(PROJECT_KINDS),
  repoUrl: optionalUrl,
  demoUrl: optionalUrl,
  videoUrl: optionalUrl,
  techStack: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
});

export const createProjectSchema = projectBasicsSchema.extend({
  inviteEmails: z
    .array(z.email().transform((v) => v.toLowerCase()))
    .max(8)
    .default([]),
});
export type CreateProjectInput = z.input<typeof createProjectSchema>;

export const updateProjectSchema = projectBasicsSchema.partial().extend({ id: uuid });

export const submitProjectSchema = z.object({ projectId: uuid });

export const rubricScoreSchema = z.object({
  criterionKey: z.string().min(1),
  score: z.number().int().min(0).max(10),
});

export const reviewProjectSchema = z
  .object({
    projectId: uuid,
    decision: z.enum(REVIEW_DECISIONS),
    scores: z.array(rubricScoreSchema).min(1, "Score every rubric criterion"),
    feedback: z.string().trim().max(4000).optional(),
    requiredChanges: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  })
  .refine(
    (v) => v.decision !== "request_revision" || v.requiredChanges.length > 0 || !!v.feedback,
    {
      message: "Tell the team what to change",
      path: ["feedback"],
    },
  );
export type ReviewProjectInput = z.input<typeof reviewProjectSchema>;

export const publishProjectSchema = z.object({
  projectId: uuid,
  featured: z.boolean().default(false),
});
