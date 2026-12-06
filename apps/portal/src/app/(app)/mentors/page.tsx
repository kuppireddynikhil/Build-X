import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import type { BadgeVariant } from "@buildx/ui/components/badge";
import { ErrorState } from "@buildx/ui/blocks/states";
import { Button } from "@buildx/ui/components/button";
import type { Metadata } from "next";
import Link from "next/link";
import {
  type GuidanceMessage,
  type GuidanceTicketItem,
  GuidanceWorkspace,
} from "./guidance-client";

export const metadata: Metadata = { title: "Guidance & Mentors" };
export const dynamic = "force-dynamic";

function mapDisplayStatus(
  status: "open" | "pending" | "resolved" | "closed",
  hasStaffReply: boolean,
): { label: string; variant: BadgeVariant } {
  switch (status) {
    case "open":
      return hasStaffReply
        ? { label: "Replied", variant: "success" }
        : { label: "Pending", variant: "warning" };
    case "pending":
      return hasStaffReply
        ? { label: "Replied", variant: "success" }
        : { label: "In Progress", variant: "info" };
    case "resolved":
      return { label: "Resolved", variant: "success" };
    case "closed":
      return { label: "Closed", variant: "muted" };
  }
}

export default async function MentorsGuidancePage() {
  const access = await requireAccess();
  const supabase = await createClient();

  const { data: ticketsRaw, error: ticketsError } = await supabase
    .from("support_tickets")
    .select(
      "id, number, subject, category, status, created_at, last_message_at, requester_last_read_at",
    )
    .eq("requester_id", access.userId)
    .eq("kind", "guidance")
    .order("last_message_at", { ascending: false });

  if (ticketsError) {
    return (
      <div className="max-w-6xl space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Guidance &amp; Mentors</h1>
          <p className="text-muted-foreground text-sm">
            Connect with the Build-X support team for project guidance, technical assistance and
            mentorship.
          </p>
        </div>
        <ErrorState
          title="Couldn't load guidance requests"
          description="We ran into a database error while fetching your guidance history."
          action={
            <Button asChild variant="outline">
              <Link href="/mentors">Try again</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const ticketRows = ticketsRaw ?? [];
  const ticketIds = ticketRows.map((t) => t.id);

  const { data: messagesRaw, error: messagesError } = ticketIds.length
    ? await supabase
        .from("ticket_messages")
        .select("id, ticket_id, author_id, body, created_at")
        .in("ticket_id", ticketIds)
        .eq("is_internal", false)
        .order("created_at", { ascending: true })
    : { data: [], error: null };

  if (messagesError) {
    return (
      <div className="max-w-6xl space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Guidance &amp; Mentors</h1>
          <p className="text-muted-foreground text-sm">
            Connect with the Build-X support team for project guidance, technical assistance and
            mentorship.
          </p>
        </div>
        <ErrorState
          title="Couldn't load conversation history"
          description="We ran into a database error while retrieving your messages."
          action={
            <Button asChild variant="outline">
              <Link href="/mentors">Try again</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const messages = messagesRaw ?? [];
  const staffAuthorIds = [
    ...new Set(
      messages
        .map((m) => m.author_id)
        .filter((id): id is string => Boolean(id) && id !== access.userId),
    ),
  ];

  const { data: staffProfiles } = staffAuthorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", staffAuthorIds)
    : { data: [] as { id: string; full_name: string | null }[] };

  const staffNameMap = new Map(
    (staffProfiles ?? []).map((p) => [p.id, p.full_name ?? "Build-X Support Team"]),
  );

  const messagesByTicket = new Map<string, GuidanceMessage[]>();
  for (const m of messages) {
    const isStudent = m.author_id === access.userId;
    const item: GuidanceMessage = {
      id: m.id,
      ticketId: m.ticket_id,
      authorId: m.author_id,
      authorLabel: isStudent
        ? "You"
        : ((m.author_id ? staffNameMap.get(m.author_id) : undefined) ?? "Build-X Support Team"),
      isStudent,
      body: m.body,
      createdAt: m.created_at,
    };
    const list = messagesByTicket.get(m.ticket_id) ?? [];
    list.push(item);
    messagesByTicket.set(m.ticket_id, list);
  }

  const items: GuidanceTicketItem[] = ticketRows.map((t) => {
    const thread = messagesByTicket.get(t.id) ?? [];
    const staffMessages = thread.filter((m) => !m.isStudent);
    const hasStaffReply = staffMessages.length > 0;
    const lastReadMs = t.requester_last_read_at ? new Date(t.requester_last_read_at).getTime() : 0;
    const hasUnread = staffMessages.some((m) => new Date(m.createdAt).getTime() > lastReadMs);
    const mapped = mapDisplayStatus(t.status, hasStaffReply);

    return {
      id: t.id,
      number: t.number,
      subject: t.subject,
      category: t.category ?? "General",
      status: t.status,
      displayStatus: mapped.label,
      statusVariant: mapped.variant,
      createdAt: t.created_at,
      lastMessageAt: t.last_message_at,
      preview: thread[0]?.body ?? "",
      hasUnread,
      hasStaffReply,
      messages: thread,
    };
  });

  return (
    <div className="max-w-6xl">
      <GuidanceWorkspace userId={access.userId} tickets={items} />
    </div>
  );
}
