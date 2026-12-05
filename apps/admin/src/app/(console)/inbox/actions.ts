"use server";

import { permissionActionClient } from "@buildx/auth/actions";
import { audit } from "@buildx/auth/server";
import { createAdminClient } from "@buildx/db/admin";
import { createClient } from "@buildx/db/server";
import type { Json } from "@buildx/db/types";
import type { OutboxEmail } from "@buildx/email/send";
import { AppError } from "@buildx/utils";
import { replyToThreadSchema, threadStatusSchema } from "@buildx/validators";
import { revalidatePath } from "next/cache";
import sanitizeHtml from "sanitize-html";
import { newMessageId } from "@/lib/inbox";

/**
 * Reply in-thread. Sets Message-ID / In-Reply-To / References so Gmail & Outlook thread it,
 * stores the outbound message, and hands delivery to the outbox (jobs worker → Resend, retried).
 */
export const replyToThreadAction = permissionActionClient("email:send")
  .metadata({ actionName: "inbox.reply" })
  .inputSchema(replyToThreadSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const supabase = await createClient();
    const [{ data: thread }, { data: identity }] = await Promise.all([
      supabase.from("inbox_threads").select("id, subject").eq("id", input.threadId).maybeSingle(),
      supabase
        .from("email_identities")
        .select("id, local_part, domain, allowed_roles")
        .eq("id", input.identityId)
        .eq("is_active", true)
        .maybeSingle(),
    ]);
    if (!thread) throw new AppError("NOT_FOUND", "Thread not found.");
    if (!identity) throw new AppError("VALIDATION", "Pick a sender identity.");
    const myRoles = new Set(access.roles.map((r) => r.role));
    if (identity.allowed_roles.length && !identity.allowed_roles.some((r) => myRoles.has(r))) {
      throw new AppError("FORBIDDEN", "You can't send as this identity.");
    }

    const { data: last } = await supabase
      .from("inbox_messages")
      .select("message_id, references, from_email, direction")
      .eq("thread_id", thread.id)
      .eq("direction", "inbound")
      .order("received_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!last) throw new AppError("VALIDATION", "There's no inbound message to reply to.");

    const html = sanitizeHtml(input.bodyHtml);
    const messageId = newMessageId();
    const references = [...last.references, last.message_id].slice(-20);
    const subject = /^re:/i.test(thread.subject) ? thread.subject : `Re: ${thread.subject}`;
    const from = `${identity.local_part}@${identity.domain}`;

    const { data: stored, error } = await supabase
      .from("inbox_messages")
      .insert({
        thread_id: thread.id,
        direction: "outbound",
        message_id: messageId,
        in_reply_to: last.message_id,
        references,
        from_email: from,
        to_emails: [last.from_email],
        cc_emails: input.cc,
        subject,
        html_body: html,
        identity_id: identity.id,
        sent_by: access.userId,
        received_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error) throw error;

    const payload: OutboxEmail = {
      to: last.from_email,
      cc: input.cc,
      identity: identity.local_part,
      identityId: identity.id,
      subject,
      html,
      props: {},
      threadId: thread.id,
      attachments: [],
      headers: {
        "Message-ID": messageId,
        "In-Reply-To": last.message_id,
        References: references.join(" "),
      },
    };
    // outbox is service-role only (permission checked above).
    const { error: outboxError } = await createAdminClient()
      .from("outbox")
      .insert({
        topic: "email",
        payload: payload as unknown as Json,
        idempotency_key: `inbox-reply:${stored.id}`,
      });
    if (outboxError) throw outboxError;

    await supabase
      .from("inbox_threads")
      .update({ status: "pending", last_message_at: new Date().toISOString() })
      .eq("id", thread.id);
    await audit({
      access,
      action: "inbox.replied",
      entityType: "inbox_thread",
      entityId: thread.id,
      after: { to: last.from_email, from },
    });
    revalidatePath(`/inbox/${thread.id}`);
  });

export const setThreadStatusAction = permissionActionClient("email:send")
  .metadata({ actionName: "inbox.setStatus" })
  .inputSchema(threadStatusSchema)
  .action(async ({ parsedInput, ctx: { access } }) => {
    const { error } = await (
      await createClient()
    )
      .from("inbox_threads")
      .update({
        status: parsedInput.status,
        archived_at: parsedInput.status === "closed" ? new Date().toISOString() : null,
      })
      .eq("id", parsedInput.threadId);
    if (error) throw error;
    await audit({
      access,
      action: "inbox.status_changed",
      entityType: "inbox_thread",
      entityId: parsedInput.threadId,
      after: { status: parsedInput.status },
    });
    revalidatePath(`/inbox/${parsedInput.threadId}`);
    revalidatePath("/inbox");
  });
