"use server";

import { authActionClient } from "@buildx/auth/actions";
import { createAdminClient } from "@buildx/db/admin";
import { createClient } from "@buildx/db/server";
import { createPresignedUpload } from "@buildx/storage";
import { z } from "zod";

/** Kinds students may upload from the portal. */
const STUDENT_KINDS = ["avatar", "projectImage", "projectVideo"] as const;

/**
 * Generate a presigned upload URL.
 * Files are uploaded directly to Cloudflare R2.
 */
export const presignUploadAction = authActionClient
  .metadata({ actionName: "uploads.presign" })
  .inputSchema(
    z.object({
      kind: z.enum(STUDENT_KINDS),
      name: z.string().max(200),
      type: z.string().max(100),
      size: z.number().int().positive(),
    }),
  )
  .action(async ({ parsedInput: f, ctx: { access } }) => {
    const signed = await createPresignedUpload({
      kind: f.kind,
      ownerId: access.userId,
      filename: f.name,
      contentType: f.type,
      size: f.size,
    });

    // Track uploaded files for cleanup and moderation.
    const { error } = await createAdminClient().from("media_assets").insert({
      bucket: signed.bucket,
      key: signed.key,
      content_type: f.type,
      size: f.size,
      uploaded_by: access.userId,
    });

    if (error) {
      throw new Error(error.message);
    }

    return signed;
  });

/**
 * Save uploaded project image or video details
 * in the project_media table.
 */
export const addProjectMediaAction = authActionClient
  .metadata({ actionName: "projects.media.add" })
  .inputSchema(
    z.object({
      projectId: z.string().uuid(),
      kind: z.enum(["image", "video"]),
      key: z.string().min(1),
      url: z.string().url(),
      alt: z.string().max(200).optional(),
      position: z.number().int().min(0),
    }),
  )
  .action(async ({ parsedInput: input }) => {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("project_media")
      .insert({
        project_id: input.projectId,
        kind: input.kind,
        storage_key: input.key,
        url: input.url,
        alt: input.alt ?? null,
        position: input.position,
      })
      .select("id")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return { id: data.id };
  });
