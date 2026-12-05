import { can, requirePermission } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { Badge } from "@buildx/ui/components/badge";
import { Card, CardContent, CardHeader } from "@buildx/ui/components/card";
import { formatDateTime } from "@buildx/utils";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { emailFrameDoc, sanitizeEmailHtml } from "@/lib/sanitize-email";
import { ReplyBox, ThreadStatusSelect } from "./thread-controls";

export const metadata: Metadata = { title: "Thread" };

function escapeText(t: string) {
  return t
    .replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)
    .replace(/\n/g, "<br>");
}

export default async function ThreadPage({ params }: PageProps<"/inbox/[id]">) {
  const { id } = await params;
  const access = await requirePermission("email:read");
  const supabase = await createClient();
  const { data: thread } = await supabase
    .from("inbox_threads")
    .select("id, subject, mailbox, status, is_spam")
    .eq("id", id)
    .maybeSingle();
  if (!thread) notFound();
  const [{ data: messages }, { data: identities }] = await Promise.all([
    supabase
      .from("inbox_messages")
      .select(
        "id, direction, from_email, from_name, to_emails, subject, text_body, html_body, received_at, is_internal_note",
      )
      .eq("thread_id", id)
      .order("received_at", { ascending: true }),
    supabase
      .from("email_identities")
      .select("id, display_name, local_part, domain, allowed_roles, is_default")
      .eq("is_active", true),
  ]);
  const myRoles = new Set(access.roles.map((r) => r.role));
  const usable = (identities ?? []).filter(
    (i) => i.allowed_roles.length === 0 || i.allowed_roles.some((r) => myRoles.has(r)),
  );
  const preferred =
    usable.find((i) => thread.mailbox.startsWith(`${i.local_part}@`)) ??
    usable.find((i) => i.is_default) ??
    usable[0];

  return (
    <div className="grid max-w-4xl gap-4">
      <PageHeader
        title={thread.subject}
        description={thread.mailbox}
        breadcrumbs={[{ label: "Inbox", href: "/inbox" }, { label: thread.subject }]}
        actions={
          can(access, "email:send") ? (
            <ThreadStatusSelect threadId={thread.id} status={thread.status} />
          ) : (
            <Badge>{thread.status}</Badge>
          )
        }
      />
      {(messages ?? []).map((m) => (
        <Card
          key={m.id}
          className={m.direction === "outbound" ? "border-primary/30 bg-primary/5" : undefined}
        >
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium">
                {m.from_name ? `${m.from_name} <${m.from_email}>` : m.from_email}
              </p>
              <p className="text-muted-foreground truncate text-xs">to {m.to_emails.join(", ")}</p>
            </div>
            <span className="text-muted-foreground shrink-0 text-xs">
              {formatDateTime(m.received_at)}
            </span>
          </CardHeader>
          <CardContent>
            <iframe
              title={`Message from ${m.from_email}`}
              sandbox="allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer"
              className="h-80 w-full resize-y rounded-md border bg-white"
              srcDoc={emailFrameDoc(
                m.html_body ? sanitizeEmailHtml(m.html_body) : escapeText(m.text_body ?? ""),
              )}
            />
          </CardContent>
        </Card>
      ))}
      {can(access, "email:send") && preferred ? (
        <ReplyBox
          threadId={thread.id}
          identities={usable.map((i) => ({
            id: i.id,
            label: `${i.display_name} <${i.local_part}@${i.domain}>`,
          }))}
          defaultIdentityId={preferred.id}
        />
      ) : null}
    </div>
  );
}
