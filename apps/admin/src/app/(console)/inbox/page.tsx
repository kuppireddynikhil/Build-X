import { requirePermission } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { EmptyState } from "@buildx/ui/blocks/states";
import { Badge } from "@buildx/ui/components/badge";
import { timeAgo } from "@buildx/utils";
import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Inbox" };

const TABS = [
  { key: "open", label: "Open" },
  { key: "pending", label: "Pending" },
  { key: "closed", label: "Closed" },
  { key: "spam", label: "Spam" },
] as const;

export default async function InboxPage({ searchParams }: PageProps<"/inbox">) {
  await requirePermission("email:read");
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "open";
  const mailbox = typeof sp.mailbox === "string" ? sp.mailbox : undefined;

  let query = (await createClient())
    .from("inbox_threads")
    .select(
      "id, subject, mailbox, status, participant_emails, last_message_at, assigned_to, is_spam",
    )
    .order("last_message_at", { ascending: false })
    .limit(100);
  query = tab === "spam" ? query.eq("is_spam", true) : query.eq("status", tab).eq("is_spam", false);
  if (mailbox) query = query.eq("mailbox", mailbox);
  const { data: threads } = await query;

  return (
    <div>
      <PageHeader
        title="Inbox"
        description="Shared inbox for every @buildxsvce.me address (Cloudflare Email Routing → worker → here)."
      />
      <nav aria-label="Inbox filters" className="mb-4 flex gap-1 border-b">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/inbox?tab=${t.key}${mailbox ? `&mailbox=${encodeURIComponent(mailbox)}` : ""}`}
            aria-current={tab === t.key ? "page" : undefined}
            className="text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground -mb-px border-b-2 border-transparent px-3 py-2 text-sm aria-[current=page]:font-medium"
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {threads?.length ? (
        <ul className="bg-card divide-y rounded-xl border">
          {threads.map((t) => (
            <li key={t.id}>
              <Link
                href={`/inbox/${t.id}`}
                className="hover:bg-muted/50 flex items-center gap-4 p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{t.subject}</p>
                  <p className="text-muted-foreground truncate text-sm">
                    {t.participant_emails.filter((e) => !e.endsWith("@buildxsvce.me")).join(", ") ||
                      t.participant_emails[0]}
                  </p>
                </div>
                <Badge variant="outline" className="hidden sm:inline-flex">
                  {t.mailbox.split("@")[0]}
                </Badge>
                <span className="text-muted-foreground shrink-0 text-xs">
                  {timeAgo(t.last_message_at)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Inbox}
          title="Inbox zero"
          description="New mail to any @buildxsvce.me address lands here."
        />
      )}
      {/* TODO(admin): assignment, labels, bulk close, search, link thread → CRM contact / support ticket. */}
    </div>
  );
}
