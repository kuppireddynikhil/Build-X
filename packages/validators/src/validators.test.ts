import { describe, expect, it } from "vitest";
import { collegeEmail } from "./common";
import { PROJECT_TRANSITIONS } from "./enums";
import { createGuidanceRequestSchema, replyGuidanceRequestSchema } from "./guidance";
import { DEFAULT_ROLE_PERMISSIONS } from "./permissions";
import { changePasswordSchema, updateProfileSchema } from "./profile";
import { createProjectSchema, reviewProjectSchema } from "./project";

const id = "00000000-0000-4000-8000-000000000001";

describe("collegeEmail", () => {
  const schema = collegeEmail(["svce.ac.in"]);
  it("accepts and normalises college addresses", () => {
    expect(schema.parse("  Student@SVCE.ac.in ")).toBe("student@svce.ac.in");
  });
  it("rejects other domains, including look-alikes", () => {
    expect(schema.safeParse("someone@gmail.com").success).toBe(false);
    expect(schema.safeParse("x@svce.ac.in.evil.com").success).toBe(false);
  });
});

describe("project state machine", () => {
  it("only lets archived be terminal", () => {
    expect(PROJECT_TRANSITIONS.archived).toEqual([]);
    expect(PROJECT_TRANSITIONS.draft).toContain("submitted");
    expect(PROJECT_TRANSITIONS.draft).not.toContain("published");
  });
});

describe("permissions", () => {
  it("students can never review or publish", () => {
    expect(DEFAULT_ROLE_PERMISSIONS.student).not.toContain("projects:review");
    expect(DEFAULT_ROLE_PERMISSIONS.student).not.toContain("projects:publish");
  });
  it("partners cannot read unpublished projects", () => {
    expect(DEFAULT_ROLE_PERMISSIONS.partner).not.toContain("projects:read");
  });
});

describe("project schemas", () => {
  it("lower-cases and caps teammate invites", () => {
    const base = {
      title: "StudySync",
      tagline: "Plan study groups in seconds",
      departmentId: id,
      kind: "team" as const,
    };
    expect(
      createProjectSchema.parse({ ...base, inviteEmails: ["A@SVCE.AC.IN"] }).inviteEmails,
    ).toEqual(["a@svce.ac.in"]);
    expect(
      createProjectSchema.safeParse({ ...base, inviteEmails: Array(9).fill("a@svce.ac.in") })
        .success,
    ).toBe(false);
  });
  it("requires feedback or changes when requesting a revision", () => {
    const review = {
      projectId: id,
      decision: "request_revision" as const,
      scores: [{ criterionKey: "impact", score: 5 }],
    };
    expect(reviewProjectSchema.safeParse(review).success).toBe(false);
    expect(reviewProjectSchema.safeParse({ ...review, feedback: "Add a demo video" }).success).toBe(
      true,
    );
  });
});

describe("profile and guidance schemas", () => {
  it("validates profile fields, URL domains, and deduplicates skills", () => {
    const valid = updateProfileSchema.parse({
      fullName: "  Kavya Ramesh  ",
      rollNumber: " 2023CSE002 ",
      handle: " Kavya-02 ",
      bio: "  Builder at SVCE  ",
      skillIds: [id, id],
      githubUrl: "https://github.com/kavya02",
      linkedinUrl: "https://www.linkedin.com/in/kavya02",
      portfolioUrl: "https://kavya.dev",
    });
    expect(valid.fullName).toBe("Kavya Ramesh");
    expect(valid.handle).toBe("kavya-02");
    expect(valid.skillIds).toEqual([id]);

    expect(
      updateProfileSchema.safeParse({
        fullName: "Kavya",
        rollNumber: "2023CSE002",
        handle: "kavya-02",
        githubUrl: "https://gitlab.com/kavya02",
      }).success,
    ).toBe(false);

    expect(
      updateProfileSchema.safeParse({
        fullName: "Kavya",
        rollNumber: "2023CSE002",
        handle: "kavya-02",
        portfolioUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("enforces password length and confirmation match", () => {
    expect(
      changePasswordSchema.safeParse({
        newPassword: "short",
        confirmPassword: "short",
      }).success,
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        newPassword: "BuildX@StrongPass2026",
        confirmPassword: "MismatchPassword2026",
      }).success,
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        newPassword: "BuildX@StrongPass2026",
        confirmPassword: "BuildX@StrongPass2026",
      }).success,
    ).toBe(true);
  });

  it("validates guidance request creation and replies", () => {
    expect(
      createGuidanceRequestSchema.safeParse({
        subject: "Need architecture review",
        category: "Project Guidance",
        description: "Looking for feedback on our Supabase RLS design.",
      }).success,
    ).toBe(true);

    expect(
      replyGuidanceRequestSchema.safeParse({
        ticketId: id,
        body: "   ",
      }).success,
    ).toBe(false);
  });
});
