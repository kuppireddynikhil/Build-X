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
import { NotificationList } from "./notification-list";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const access = await requireAccess();
  const { data } = await (
    await createClient()
  )
    .from("notifications")
    .select("id, type, title, body, href, data, read_at, created_at")
    .eq("user_id", access.userId)
    .order("created_at", { ascending: false })
    .limit(100);
  const items = data ?? [];
  const notifications = items.map((item) => ({
    id: item.id,
    type: item.type,
    title: item.title,
    body: item.body,
    href: item.href,
    readAt: item.read_at,
    createdAt: timeAgo(item.created_at),
    status: item.type === "project.status_changed" ? getProjectStatus(item.data) : null,
  }));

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
      {notifications.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="You're all caught up"
          description="Project updates, invites and certificates show up here."
          className="bg-card mt-6"
        />
      ) : (
        <NotificationList notifications={notifications} />
      )}
    </div>
  );
}

function getProjectStatus(data: unknown): string | null {
  if (typeof data !== "object" || data === null || !("to" in data)) return null;
  return typeof data.to === "string" ? data.to : null;
}
