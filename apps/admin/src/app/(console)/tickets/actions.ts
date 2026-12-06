"use server";

import { permissionActionClient } from "@buildx/auth/actions";
import { audit } from "@buildx/auth/server";
import { createAdminClient } from "@buildx/db/admin";
import { createClient } from "@buildx/db/server";
import { notify } from "@buildx/notifications/server";
import { AppError } from "@buildx/utils";
import { adminTicketReplySchema, adminTicketStatusSchema } from "@buildx/validators";
import { revalidatePath } from "next/cache";

function escapeHtmlParagraphs(text: string) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  return `<p>${escaped.replace(/\n+/g, "</p><p>")}</p>`;
}

export const replyToTicketAction = permissionActionClient("tickets:write")
  .metadata({ actionName: "tickets.reply" })
  .inputSchema(adminTicketReplySchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const supabase = await createClient();

    const { data: ticket, error: ticketError } = await supabase
      .from("support_tickets")
      .select("id, number, subject, kind, status, requester_id, assignee_id")
      .eq("id", input.ticketId)
      .maybeSingle();

    if (ticketError) throw ticketError;
    if (!ticket) throw new AppError("NOT_FOUND", "Ticket not found.");

    const { error: msgError } = await supabase.from("ticket_messages").insert({
      ticket_id: ticket.id,
      author_id: access.userId,
      body: input.body,
      is_internal: input.isInternal,
    });
    if (msgError) throw msgError;

    const nextStatus =
      input.status ?? (!input.isInternal && ticket.status === "open" ? "pending" : ticket.status);
    const now = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("support_tickets")
      .update({
        status: nextStatus,
        assignee_id: ticket.assignee_id ?? access.userId,
        last_message_at: input.isInternal ? undefined : now,
        resolved_at:
          nextStatus === "resolved" || nextStatus === "closed"
            ? now
            : nextStatus === "open" || nextStatus === "pending"
              ? null
              : undefined,
      })
      .eq("id", ticket.id);

    if (updateError) throw updateError;

    if (!input.isInternal && ticket.requester_id) {
      try {
        await notify(createAdminClient(), "support.ticket_replied", {
          userId: ticket.requester_id,
          title: `Support reply on #${ticket.number}: ${ticket.subject}`,
          body: input.body.slice(0, 140),
          href: ticket.kind === "guidance" ? "/mentors" : "/help",
          data: { ticketId: ticket.id, number: ticket.number },
          email: {
            template: "support-ticket-reply",
            props: {
              ticketNumber: ticket.number,
              replyHtml: escapeHtmlParagraphs(input.body),
            },
          },
        });
      } catch (e) {
        console.error("[tickets.reply] failed to notify requester", e);
      }
    }

    await audit({
      access,
      action: input.isInternal ? "ticket.internal_note" : "ticket.replied",
      entityType: "support_ticket",
      entityId: ticket.id,
      after: { status: nextStatus, isInternal: input.isInternal },
    });

    revalidatePath("/tickets");
    revalidatePath(`/tickets/${ticket.id}`);
    return { status: nextStatus };
  });

export const updateTicketStatusAction = permissionActionClient("tickets:write")
  .metadata({ actionName: "tickets.setStatus" })
  .inputSchema(adminTicketStatusSchema)
  .action(async ({ parsedInput: input, ctx: { access } }) => {
    const supabase = await createClient();
    const now = new Date().toISOString();

    const { error } = await supabase
      .from("support_tickets")
      .update({
        status: input.status,
        resolved_at: input.status === "resolved" || input.status === "closed" ? now : null,
      })
      .eq("id", input.ticketId);

    if (error) throw error;

    await audit({
      access,
      action: "ticket.status_changed",
      entityType: "support_ticket",
      entityId: input.ticketId,
      after: { status: input.status },
    });

    revalidatePath("/tickets");
    revalidatePath(`/tickets/${input.ticketId}`);
    return { status: input.status };
  });
