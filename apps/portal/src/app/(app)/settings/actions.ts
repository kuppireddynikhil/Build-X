"use server";

import { audit } from "@buildx/auth/server";
import { authActionClient } from "@buildx/auth/actions";
import { createClient } from "@buildx/db/server";
import { AppError } from "@buildx/utils";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/),
  bio: z.string().max(500).optional(),
  graduationYear: z.number().int().min(2000).max(2100),
  githubUrl: z.string().url().optional().or(z.literal("")),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  openToCollab: z.boolean(),
});

export const updateProfileAction = authActionClient
  .metadata({ actionName: "profile.update" })
  .inputSchema(updateProfileSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const supabase = await createClient();

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: input.fullName,
        handle: input.handle,
        bio: input.bio || null,
        graduation_year: input.graduationYear,
        github_url: input.githubUrl || null,
        linkedin_url: input.linkedinUrl || null,
        open_to_collab: input.openToCollab,
      })
      .eq("id", access.userId);

    if (error) {
      if (error.code === "23505") {
        throw new AppError("CONFLICT", "That handle is already taken.");
      }
      throw error;
    }

    await audit({
      access,
      action: "profile.updated",
      entityType: "profile",
      entityId: access.userId,
    });

    revalidatePath("/settings");

    return { success: true };
  });
