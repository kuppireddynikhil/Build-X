"use server";

import { authActionClient } from "@buildx/auth/actions";
import { audit, getUser } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { AppError } from "@buildx/utils";
import { changePasswordSchema, updateProfileSchema } from "@buildx/validators";
import { revalidatePath } from "next/cache";
import { env } from "@/env";
import { revalidateSite } from "@/lib/revalidate-site";

export const updateProfileAction = authActionClient
  .metadata({ actionName: "profile.update" })
  .inputSchema(updateProfileSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const supabase = await createClient();

    const { data: existing, error: fetchError } = await supabase
      .from("profiles")
      .select("handle")
      .eq("id", access.userId)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!existing) throw new AppError("NOT_FOUND", "Your profile could not be found.");

    // College email is never included in the update payload and is also protected by a DB trigger.
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        full_name: input.fullName,
        roll_number: input.rollNumber,
        handle: input.handle,
        bio: input.bio ?? null,
        github_url: input.githubUrl ?? null,
        linkedin_url: input.linkedinUrl ?? null,
        portfolio_url: input.portfolioUrl ?? null,
      })
      .eq("id", access.userId);

    if (updateError) {
      if (updateError.code === "23505") {
        throw new AppError("CONFLICT", "That username is already taken. Choose another one.");
      }
      if (updateError.code === "23514") {
        throw new AppError("VALIDATION", "One or more profile fields failed validation.");
      }
      throw updateError;
    }

    const { error: skillsError } = await supabase.rpc("set_my_profile_skills", {
      p_skill_ids: input.skillIds,
    });
    if (skillsError) throw skillsError;

    await audit({
      access,
      action: "profile.updated",
      entityType: "profile",
      entityId: access.userId,
      after: {
        handle: input.handle,
        skillCount: input.skillIds.length,
      },
    });

    revalidatePath("/settings");
    revalidatePath("/portfolio");
    revalidatePath("/");

    const tags = ["profiles", `maker:${input.handle}`];
    if (existing.handle && existing.handle !== input.handle) {
      tags.push(`maker:${existing.handle}`);
    }
    await revalidateSite(tags);

    return {
      fullName: input.fullName,
      rollNumber: input.rollNumber,
      handle: input.handle,
      bio: input.bio ?? "",
      skillIds: input.skillIds,
      githubUrl: input.githubUrl ?? "",
      linkedinUrl: input.linkedinUrl ?? "",
      portfolioUrl: input.portfolioUrl ?? "",
    };
  });

export const updatePasswordAction = authActionClient
  .metadata({ actionName: "profile.updatePassword" })
  .inputSchema(changePasswordSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const passwordAuthEnabled =
      process.env.NODE_ENV !== "production" && env.ALLOW_DEV_PASSWORD_LOGIN === "true";

    if (!passwordAuthEnabled) {
      throw new AppError(
        "FORBIDDEN",
        "Password authentication is disabled by BuildX policy. Sign in with your college email OTP or Google Workspace account.",
      );
    }

    const supabase = await createClient();
    const user = await getUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Please sign in again to continue.");

    const { data: claimsData } = await supabase.auth.getClaims();
    const amr = ((claimsData?.claims as { amr?: Array<{ method?: string }> } | undefined)?.amr ??
      []) as Array<{ method?: string }>;
    const signedInWithPassword = amr.some((a) => a.method === "pwd" || a.method === "password");

    if (signedInWithPassword) {
      if (!input.currentPassword) {
        throw new AppError("VALIDATION", "Enter your current password to confirm this change.");
      }
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: access.email,
        password: input.currentPassword,
      });
      if (reauthError) {
        throw new AppError("VALIDATION", "Your current password is incorrect.");
      }
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: input.newPassword,
    });
    if (updateError) {
      throw new AppError("VALIDATION", updateError.message);
    }

    await audit({
      access,
      action: "profile.password_updated",
      entityType: "profile",
      entityId: access.userId,
    });

    return { updated: true };
  });
