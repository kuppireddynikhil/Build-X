"use server";

import { permissionActionClient } from "@buildx/auth/actions";
import { audit } from "@buildx/auth/server";
import { createAdminClient } from "@buildx/db/admin";
import { createClient } from "@buildx/db/server";
import type { Json } from "@buildx/db/types";
import { AppError } from "@buildx/utils";
import { issueCertificatesSchema, revokeCertificateSchema } from "@buildx/validators";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const issueByEmailSchema = issueCertificatesSchema.omit({ recipientIds: true }).extend({
  recipientEmails: z
    .array(z.email().transform((e) => e.toLowerCase()))
    .min(1)
    .max(1000),
});

/** Message consumed by services/jobs (certificates queue): render PDF → R2 → certificates row → outbox email. */
export type CertificateJob = {
  templateId: string;
  title: string;
  recipientId: string;
  eventId: string | null;
  projectId: string | null;
  identityId: string | null;
  attachPdf: boolean;
  issuedBy: string;
};

/**
 * Bulk issue: resolves emails → profiles and enqueues one pgmq message per recipient.
 * Rendering happens in the jobs worker so a 500-person event doesn't block a request.
 */
export const issueCertificatesAction = permissionActionClient("certificates:issue")
  .metadata({ actionName: "certificates.issue" })
  .inputSchema(issueByEmailSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const admin = createAdminClient();
    const emails = [...new Set(input.recipientEmails)];
    const { data: profiles, error } = await admin
      .from("profiles")
      .select("id, email")
      .in("email", emails)
      .is("deleted_at", null);
    if (error) throw error;
    const found = new Set((profiles ?? []).map((p) => p.email));
    const missing = emails.filter((e) => !found.has(e));
    if (!profiles?.length)
      throw new AppError("VALIDATION", "None of those emails belong to BuildX users.");

    const messages = profiles.map((p): CertificateJob => ({
      templateId: input.templateId,
      title: input.title,
      recipientId: p.id,
      eventId: input.eventId ?? null,
      projectId: input.projectId ?? null,
      identityId: input.identityId ?? null,
      attachPdf: input.attachPdf,
      issuedBy: access.userId,
    }));
    // queue_send is service-role only; permission was checked above.
    for (const message of messages) {
      const { error: qErr } = await admin.rpc("queue_send", {
        p_queue: "certificates",
        p_message: message as unknown as Json,
      });
      if (qErr) throw qErr;
    }
    await audit({
      access,
      action: "certificates.issue_queued",
      entityType: "certificate_template",
      entityId: input.templateId,
      after: { count: messages.length, title: input.title },
    });
    revalidatePath("/certificates");
    return { queued: messages.length, missing };
  });

export const revokeCertificateAction = permissionActionClient("certificates:revoke")
  .metadata({ actionName: "certificates.revoke" })
  .inputSchema(revokeCertificateSchema)
  .action(async ({ parsedInput, ctx: { access } }) => {
    const supabase = await createClient();
    const { error } = await supabase
      .from("certificates")
      .update({
        status: "revoked",
        revoked_at: new Date().toISOString(),
        revoked_reason: parsedInput.reason,
        revoked_by: access.userId,
      })
      .eq("id", parsedInput.certificateId)
      .eq("status", "valid");
    if (error) throw error;
    await audit({
      access,
      action: "certificates.revoked",
      entityType: "certificate",
      entityId: parsedInput.certificateId,
      after: { reason: parsedInput.reason },
    });
    revalidatePath("/certificates");
  });
