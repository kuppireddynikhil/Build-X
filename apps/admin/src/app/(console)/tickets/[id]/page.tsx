import { can, requirePermission } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import { Badge } from "@buildx/ui/components/badge";
import { Card, CardContent, CardHeader } from "@buildx/ui/components/card";
import { formatDateTime } from "@buildx/utils";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TicketReplyForm, TicketStatusControl } from "./ticket-controls";

export const metadata: Metadata = { title: "Ticket detail" };

export default async function AdminTicketDetailPage({ params }: PageProps<"/tickets/[id]">) {
  const { id } = await params;
  const access = await requirePermission("tickets:read");
  const supabase = await createClient();

  const { data: ticket } = await supabase
    .from("support_tickets")
    .select(
      "id, number, subject, kind, category, status, priority, requester_id, requester_email, created_at, last_message_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (!ticket) notFound();

  const { data: messages } = await supabase
    .from("ticket_messages")
    .select("id, author_id, body, is_internal, created_at")
    .eq("ticket_id", ticket.id)
    .order("created_at", { ascending: true });

  const authorIds = [
    ...new Set((messages ?? []).map((m) => m.author_id).filter((x): x is string => Boolean(x))),
  ];
  const { data: profiles } = authorIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", authorIds)
    : { data: [] as { id: string; full_name: string | null; email: string }[] };
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name ?? p.email]));

  return (
    <div className="grid max-w-4xl gap-5">
      <PageHeader
        title={`#${ticket.number} · ${ticket.subject}`}
        description={`${ticket.kind.toUpperCase()}${ticket.category ? ` · ${ticket.category}` : ""} · ${ticket.requester_email}`}
        breadcrumbs={[{ label: "Tickets", href: "/tickets" }, { label: `#${ticket.number}` }]}
        actions={
          can(access, "tickets:write") ? (
            <TicketStatusControl ticketId={ticket.id} status={ticket.status} />
          ) : (
            <StatusBadge status={ticket.status} />
          )
        }
      />

      <div className="grid gap-3">
        {(messages ?? []).map((m) => {
          const isRequester = m.author_id === ticket.requester_id;
          const authorLabel = m.author_id ? (profileMap.get(m.author_id) ?? "User") : "System";
          return (
            <Card
              key={m.id}
              className={
                m.is_internal
                  ? "border-warning/50 bg-warning/5"
                  : !isRequester
                    ? "border-primary/30 bg-primary/5"
                    : undefined
              }
            >
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{authorLabel}</span>
                  {isRequester ? <Badge variant="outline">Student</Badge> : <Badge>Staff</Badge>}
                  {m.is_internal ? <Badge variant="warning">Internal note</Badge> : null}
                </div>
                <span className="text-muted-foreground text-xs">
                  {formatDateTime(m.created_at)}
                </span>
              </CardHeader>
              <CardContent className="text-sm break-words whitespace-pre-wrap">
                {m.body}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {can(access, "tickets:write") ? (
        <TicketReplyForm ticketId={ticket.id} currentStatus={ticket.status} />
      ) : null}
    </div>
  );
}
