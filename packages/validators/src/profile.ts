import { z } from "zod";
import { handle, optionalUrl, uuid } from "./common";

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  handle,
  departmentId: uuid,
  graduationYear: z.coerce.number().int().min(2000).max(2100),
  rollNumber: z.string().trim().min(3).max(32),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  bio: z.string().trim().max(500).optional(),
  consent: z.literal(true, { error: "You must accept the privacy policy to continue" }),
});
export type OnboardingInput = z.input<typeof onboardingSchema>;

export const profileVisibilitySchema = z.enum(["public", "campus", "private"]);
