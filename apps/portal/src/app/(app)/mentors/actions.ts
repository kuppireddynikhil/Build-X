"use server";

import { authActionClient } from "@buildx/auth/actions";
import { audit } from "@buildx/auth/server";
import { createAdminClient } from "@buildx/db/admin";
import { createClient } from "@buildx/db/server";
import { notifyMany } from "@buildx/notifications/server";
import { AppError } from "@buildx/utils";
import { createGuidanceRequestSchema, replyGuidanceRequestSchema } from "@buildx/validators";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export const createGuidanceRequestAction = authActionClient
  .metadata({ actionName: "guidance.create" })
  .inputSchema(createGuidanceRequestSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const supabase = await createClient();
    const now = new Date().toISOString();

    const { data: ticket, error: ticketError } = await supabase
      .from("support_tickets")
      .insert({
        subject: input.subject,
        kind: "guidance",
        category: input.category,
        status: "open",
        priority: "normal",
        source: "portal",
        requester_id: access.userId,
        requester_email: access.email,
        last_message_at: now,
        requester_last_read_at: now,
      })
      .select("id, number")
      .single();

    if (ticketError) throw ticketError;

    const { error: msgError } = await supabase.from("ticket_messages").insert({
      ticket_id: ticket.id,
      author_id: access.userId,
      body: input.description,
      is_internal: false,
    });

    if (msgError) throw msgError;

    // Notify support staff (non-fatal if no staff exist or notification dispatch fails).
    try {
      const admin = createAdminClient();
      const { data: staffRoles } = await admin
        .from("user_roles")
        .select("user_id")
        .in("role", ["super_admin", "admin", "club_lead"]);
      const staffIds = [
        ...new Set((staffRoles ?? []).map((r) => r.user_id).filter((id) => id !== access.userId)),
      ];
      if (staffIds.length > 0) {
        await notifyMany(admin, "support.ticket_created", staffIds, {
          title: `New guidance request #${ticket.number}: ${input.subject}`,
          body: `${input.category} · ${access.email}`,
          href: `/tickets/${ticket.id}`,
          data: { ticketId: ticket.id, number: ticket.number, kind: "guidance" },
          dedupeKey: `ticket-created:${ticket.id}`,
        });
      }
    } catch (e) {
      console.error("[guidance.create] failed to notify support staff", e);
    }

    await audit({
      access,
      action: "guidance.created",
      entityType: "support_ticket",
      entityId: ticket.id,
      after: { number: ticket.number, category: input.category },
    });

    revalidatePath("/mentors");
    return { ticketId: ticket.id };
  });

export const sendGuidanceFollowUpAction = authActionClient
  .metadata({ actionName: "guidance.reply" })
  .inputSchema(replyGuidanceRequestSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const supabase = await createClient();

    const { data: ticket, error: ticketError } = await supabase
      .from("support_tickets")
      .select("id, number, subject, status, kind, requester_id, assignee_id")
      .eq("id", input.ticketId)
      .eq("requester_id", access.userId)
      .eq("kind", "guidance")
      .maybeSingle();

    if (ticketError) throw ticketError;
    if (!ticket) {
      throw new AppError("NOT_FOUND", "Guidance request not found.");
    }
    if (ticket.status === "closed") {
      throw new AppError(
        "VALIDATION",
        "This guidance request is closed. Open a new request if you need more help.",
      );
    }

    const { error: msgError } = await supabase.from("ticket_messages").insert({
      ticket_id: ticket.id,
      author_id: access.userId,
      body: input.body,
      is_internal: false,
    });

    if (msgError) {
      if (msgError.code === "42501") {
        throw new AppError("FORBIDDEN", "You can't reply to this request.");
      }
      throw msgError;
    }

    if (ticket.assignee_id && ticket.assignee_id !== access.userId) {
      try {
        await notifyMany(createAdminClient(), "support.ticket_created", [ticket.assignee_id], {
          title: `Student replied on #${ticket.number}: ${ticket.subject}`,
          body: input.body.slice(0, 140),
          href: `/tickets/${ticket.id}`,
          data: { ticketId: ticket.id, number: ticket.number, kind: "guidance" },
        });
      } catch (e) {
        console.error("[guidance.reply] failed to notify assignee", e);
      }
    }

    await audit({
      access,
      action: "guidance.replied",
      entityType: "support_ticket",
      entityId: ticket.id,
    });

    revalidatePath("/mentors");
    return { sent: true };
  });

export const markGuidanceReadAction = authActionClient
  .metadata({ actionName: "guidance.markRead" })
  .inputSchema(z.object({ ticketId: z.uuid() }))
  .action(async ({ parsedInput: { ticketId } }) => {
    const supabase = await createClient();
    const { error } = await supabase.rpc("mark_ticket_read", { p_ticket_id: ticketId });
    if (error) throw error;
    revalidatePath("/mentors");
    return { ok: true };
  });
