"use client";

import { Badge, type BadgeVariant } from "@buildx/ui/components/badge";
import { cn } from "@buildx/ui/lib/utils";
import {
  Award,
  AtSign,
  Bell,
  CalendarClock,
  CircleDot,
  Megaphone,
  MessageSquareText,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  href: string | null;
  readAt: string | null;
  createdAt: string;
  status: string | null;
};

const filters = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "projects", label: "Projects" },
  { id: "other", label: "Other" },
] as const;

const statusDetails: Record<string, { label: string; variant: BadgeVariant }> = {
  submitted: { label: "Submitted", variant: "info" },
  under_review: { label: "Under review", variant: "info" },
  revision_required: { label: "Revision required", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  published: { label: "Published", variant: "success" },
  featured: { label: "Featured", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
};

const notificationIcons: Record<string, LucideIcon> = {
  "project.status_changed": CircleDot,
  "project.comment": MessageSquareText,
  "team.invite_sent": UsersRound,
  "event.reminder": CalendarClock,
  "certificate.issued": Award,
  "mention.created": AtSign,
  "announcement.published": Megaphone,
};

function statusDetailsFor(status: string) {
  return (
    statusDetails[status] ?? {
      label: status.replaceAll("_", " "),
      variant: "muted" as const,
    }
  );
}

function iconVariant(notification: Notification): BadgeVariant {
  if (notification.status) return statusDetailsFor(notification.status).variant;
  switch (notification.type) {
    case "certificate.issued":
    case "announcement.published":
      return "success";
    case "admin.job_failed":
      return "danger";
    case "admin.sla_breach":
    case "event.reminder":
      return "warning";
    default:
      return "info";
  }
}

export function NotificationList({ notifications }: { notifications: Notification[] }) {
  const [filter, setFilter] = React.useState<(typeof filters)[number]["id"]>("all");
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;
  const projectCount = notifications.filter((notification) =>
    notification.type.startsWith("project."),
  ).length;
  const otherCount = notifications.length - projectCount;
  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "unread") return !notification.readAt;
    if (filter === "projects") return notification.type.startsWith("project.");
    if (filter === "other") return !notification.type.startsWith("project.");
    return true;
  });

  const counts = {
    all: notifications.length,
    unread: unreadCount,
    projects: projectCount,
    other: otherCount,
  };

  return (
    <section className="mt-6 space-y-4">
      <div
        role="group"
        aria-label="Filter notifications"
        className="bg-muted flex flex-wrap gap-1 rounded-lg p-1"
      >
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            aria-controls="notification-results"
            onClick={() => setFilter(item.id)}
            className={cn(
              "focus-visible:ring-ring/50 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-[3px]",
              filter === item.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            {item.label}
            <span className="ml-1.5 text-xs opacity-75">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {filteredNotifications.length === 0 ? (
        <div
          id="notification-results"
          aria-live="polite"
          className="bg-card rounded-xl border border-dashed px-6 py-10 text-center"
        >
          <p className="font-medium">
            {filter === "unread" ? "No unread notifications" : "No notifications in this category"}
          </p>
          <p className="text-muted-foreground mt-1 text-sm">You&apos;re all caught up.</p>
        </div>
      ) : (
        <ul
          id="notification-results"
          aria-live="polite"
          className="bg-card divide-y overflow-hidden rounded-xl border"
        >
          {filteredNotifications.map((notification) => {
            const Icon = notificationIcons[notification.type] ?? Bell;
            const tone = iconVariant(notification);
            const details = notification.status ? statusDetailsFor(notification.status) : null;
            const content = (
              <div
                className={cn(
                  "flex gap-3 p-4 transition-colors",
                  !notification.readAt && "bg-primary/5",
                  notification.href && "group-hover:bg-muted/70",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full",
                    tone === "success" && "bg-success/10 text-success",
                    tone === "warning" && "bg-warning/20 text-warning-foreground dark:text-warning",
                    tone === "danger" && "bg-danger/10 text-danger",
                    tone === "info" && "bg-info/10 text-info",
                    tone === "muted" && "bg-muted text-muted-foreground",
                    tone === "default" && "bg-primary/10 text-primary",
                    tone === "secondary" && "bg-secondary text-secondary-foreground",
                    tone === "outline" && "text-foreground border",
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn("text-sm", !notification.readAt && "font-semibold")}>
                      {notification.title}
                    </p>
                    {!notification.readAt ? <Badge>New</Badge> : null}
                    {details ? <Badge variant={details.variant}>{details.label}</Badge> : null}
                  </div>
                  {notification.body ? (
                    <p className="text-muted-foreground mt-1 text-sm">{notification.body}</p>
                  ) : null}
                  <p className="text-muted-foreground mt-2 text-xs">{notification.createdAt}</p>
                </div>
              </div>
            );

            return (
              <li key={notification.id}>
                {notification.href ? (
                  <Link href={notification.href} className="group block">
                    {content}
                  </Link>
                ) : (
                  content
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
