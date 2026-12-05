import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { EmptyState } from "@buildx/ui/blocks/states";
import { Button } from "@buildx/ui/components/button";
import { timeAgo } from "@buildx/utils";
import { BellOff, Settings2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { MarkAllReadButton } from "./mark-all-read";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const access = await requireAccess();
  const { data } = await (
    await createClient()
  )
    .from("notifications")
    .select("id, title, body, href, read_at, created_at")
    .eq("user_id", access.userId)
    .order("created_at", { ascending: false })
    .limit(100);
  const items = data ?? [];

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Notifications"
        actions={
          <div className="flex gap-2">
            <MarkAllReadButton disabled={!items.some((n) => !n.read_at)} />
            <Button asChild variant="outline" size="sm">
              <Link href="/notifications/preferences">
                <Settings2 className="size-4" aria-hidden /> Preferences
              </Link>
            </Button>
          </div>
        }
      />
      {items.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="You're all caught up"
          description="Project updates, invites and certificates show up here."
        />
      ) : (
        <ul className="bg-card divide-y rounded-xl border">
          {items.map((n) => {
            const body = (
              <div className="flex gap-3 p-4">
                <span
                  aria-hidden
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-primary"}`}
                />
                <div className="min-w-0 flex-1">
                  <p className={n.read_at ? "text-sm" : "text-sm font-medium"}>{n.title}</p>
                  {n.body ? <p className="text-muted-foreground text-sm">{n.body}</p> : null}
                  <p className="text-muted-foreground mt-1 text-xs">{timeAgo(n.created_at)}</p>
                </div>
              </div>
            );
            return (
              <li key={n.id}>
                {n.href ? (
                  <Link href={n.href} className="hover:bg-muted/50 block">
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
