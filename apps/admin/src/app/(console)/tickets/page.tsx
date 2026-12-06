import { requirePermission } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { EmptyState, ErrorState } from "@buildx/ui/blocks/states";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import { Badge } from "@buildx/ui/components/badge";
import { Card, CardContent } from "@buildx/ui/components/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@buildx/ui/components/table";
import { formatDateTime, timeAgo } from "@buildx/utils";
import { LifeBuoy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Tickets" };

type SearchParams = Promise<{ kind?: string; status?: string }>;

export default async function TicketsAdminPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePermission("tickets:read");
  const params = await searchParams;
  const kindFilter = params.kind === "guidance" || params.kind === "support" ? params.kind : "all";
  const statusFilter =
    params.status === "open" ||
    params.status === "pending" ||
    params.status === "resolved" ||
    params.status === "closed"
      ? params.status
      : "all";

  const supabase = await createClient();
  let query = supabase
    .from("support_tickets")
    .select(
      "id, number, subject, kind, category, status, priority, requester_email, sla_due_at, last_message_at",
    )
    .order("last_message_at", { ascending: false })
    .limit(100);

  if (kindFilter !== "all") query = query.eq("kind", kindFilter);
  if (statusFilter !== "all") query = query.eq("status", statusFilter);

  const { data: tickets, error } = await query;

  if (error) {
    return (
      <div className="grid gap-6">
        <PageHeader
          title="Tickets &amp; Guidance"
          description="Support tickets and student guidance requests from the portal."
        />
        <ErrorState
          title="Couldn't load tickets"
          description="We encountered a database error while fetching support tickets."
        />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Tickets & Guidance"
        description="Respond to student guidance requests and support tickets."
        actions={
          <div className="flex flex-wrap gap-2 text-xs">
            {(
              [
                { label: "All", value: "all" },
                { label: "Guidance", value: "guidance" },
                { label: "Support", value: "support" },
              ] as const
            ).map((opt) => (
              <Link
                key={opt.value}
                href={`/tickets?kind=${opt.value}${statusFilter !== "all" ? `&status=${statusFilter}` : ""}`}
                className={`rounded-md border px-3 py-1.5 font-medium transition-colors ${
                  kindFilter === opt.value
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-accent"
                }`}
              >
                {opt.label}
              </Link>
            ))}
          </div>
        }
      />

      <Card>
        <CardContent className="pt-5">
          {tickets && tickets.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Requester</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last activity</TableHead>
                  <TableHead>SLA due</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs">#{t.number}</TableCell>
                    <TableCell>
                      <Link href={`/tickets/${t.id}`} className="font-medium hover:underline">
                        {t.subject}
                      </Link>
                      {t.category ? (
                        <p className="text-muted-foreground text-xs">{t.category}</p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={t.kind === "guidance" ? "info" : "outline"}
                        className="capitalize"
                      >
                        {t.kind}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{t.requester_email}</TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {timeAgo(t.last_message_at)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {formatDateTime(t.sla_due_at)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={LifeBuoy}
              title="No tickets found"
              description="Student guidance requests and support tickets will appear here."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
