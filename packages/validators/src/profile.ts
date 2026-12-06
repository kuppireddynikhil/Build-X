import { z } from "zod";
import { handle, optionalUrl, url, uuid } from "./common";

function domainOptionalUrl(domains: readonly string[], label: string) {
  return z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .pipe(
      z.union([
        z.undefined(),
        url.refine(
          (value) => {
            try {
              const host = new URL(value).hostname.toLowerCase();
              return domains.some((d) => host === d || host.endsWith(`.${d}`));
            } catch {
              return false;
            }
          },
          { message: `Enter a valid ${label} URL (${domains[0]})` },
        ),
      ]),
    );
}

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

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120, "Full name is too long"),
  rollNumber: z
    .string()
    .trim()
    .min(3, "Enter a valid roll number (at least 3 characters)")
    .max(32, "Roll number must be 32 characters or fewer")
    .regex(/^[A-Za-z0-9][A-Za-z0-9/-]*$/, "Use letters, numbers, hyphens or slashes"),
  handle: z.string().trim().toLowerCase().pipe(handle),
  bio: z
    .string()
    .trim()
    .max(500, "Bio must be 500 characters or fewer")
    .optional()
    .transform((v) => (v ? v : undefined)),
  skillIds: z
    .array(uuid)
    .max(25, "Select up to 25 skills")
    .transform((ids) => [...new Set(ids)])
    .default([]),
  githubUrl: domainOptionalUrl(["github.com"], "GitHub"),
  linkedinUrl: domainOptionalUrl(["linkedin.com"], "LinkedIn"),
  portfolioUrl: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .pipe(optionalUrl),
});
export type UpdateProfileInput = z.input<typeof updateProfileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().optional(),
    newPassword: z
      .string()
      .min(10, "Password must be at least 10 characters")
      .max(128, "Password must be 128 characters or fewer"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "New password and confirmation do not match",
    path: ["confirmPassword"],
  });
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

export const profileVisibilitySchema = z.enum(["public", "campus", "private"]);
