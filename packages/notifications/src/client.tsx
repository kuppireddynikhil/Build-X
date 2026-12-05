"use client";

import { createClient } from "@buildx/db/client";
import { type BellNotification, NotificationBell } from "@buildx/ui/blocks/notification-bell";
import { toast } from "@buildx/ui/components/sonner";
import * as React from "react";

type Row = {
  id: string;
  title: string;
  body: string | null;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

const toBell = (r: Row): BellNotification => ({
  id: r.id,
  title: r.title,
  body: r.body,
  href: r.href,
  readAt: r.read_at,
  createdAt: r.created_at,
});

/** Live notifications for the signed-in user via Supabase Realtime (RLS limits rows to the user). */
export function useNotifications(userId: string, limit = 20) {
  const supabase = React.useMemo(() => createClient(), []);
  const [items, setItems] = React.useState<BellNotification[]>([]);

  React.useEffect(() => {
    let active = true;
    supabase
      .from("notifications")
      .select("id, title, body, href, read_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit)
      .then(({ data }) => {
        if (active && data) setItems(data.map(toBell));
      });

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as Row;
          setItems((prev) => [toBell(row), ...prev].slice(0, limit));
          toast(row.title, { description: row.body ?? undefined });
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, userId, limit]);

  const markRead = React.useCallback(
    async (id: string) => {
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
      await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", id);
    },
    [supabase],
  );

  const markAllRead = React.useCallback(async () => {
    const now = new Date().toISOString();
    setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? now })));
    await supabase
      .from("notifications")
      .update({ read_at: now })
      .eq("user_id", userId)
      .is("read_at", null);
  }, [supabase, userId]);

  return { items, unreadCount: items.filter((n) => !n.readAt).length, markRead, markAllRead };
}

/** Drop-in bell for app topbars. */
export function LiveNotificationBell({
  userId,
  viewAllHref,
}: {
  userId: string;
  viewAllHref?: string;
}) {
  const { items, unreadCount, markRead, markAllRead } = useNotifications(userId);
  return (
    <NotificationBell
      items={items}
      unreadCount={unreadCount}
      onItemClick={markRead}
      onMarkAllRead={markAllRead}
      viewAllHref={viewAllHref}
    />
  );
}
