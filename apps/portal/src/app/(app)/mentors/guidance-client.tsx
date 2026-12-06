"use client";

import { createClient } from "@buildx/db/client";
import { EmptyState } from "@buildx/ui/blocks/states";
import { Badge, type BadgeVariant } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import { Textarea } from "@buildx/ui/components/input";
import { toast } from "@buildx/ui/components/sonner";
import { formatDateTime, timeAgo } from "@buildx/utils";
import { replyGuidanceRequestSchema } from "@buildx/validators";
import { Clock, GraduationCap, Lock, MessageSquare, Plus, RefreshCw, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import * as React from "react";
import { firstError } from "@/lib/action-errors";
import { markGuidanceReadAction, sendGuidanceFollowUpAction } from "./actions";

export type GuidanceMessage = {
  id: string;
  ticketId: string;
  authorId: string | null;
  authorLabel: string;
  isStudent: boolean;
  body: string;
  createdAt: string;
};

export type GuidanceTicketItem = {
  id: string;
  number: number;
  subject: string;
  category: string;
  status: "open" | "pending" | "resolved" | "closed";
  displayStatus: string;
  statusVariant: BadgeVariant;
  createdAt: string;
  lastMessageAt: string;
  preview: string;
  hasUnread: boolean;
  hasStaffReply: boolean;
  messages: GuidanceMessage[];
};

export function GuidanceWorkspace({
  userId,
  tickets,
}: {
  userId: string;
  tickets: GuidanceTicketItem[];
}) {
  const router = useRouter();
  const supabase = React.useMemo(() => createClient(), []);

  const [selectedId, setSelectedId] = React.useState<string | null>(tickets[0]?.id ?? null);
  const [replyBody, setReplyBody] = React.useState("");
  const [replyError, setReplyError] = React.useState<string | undefined>();
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const selected = React.useMemo(
    () => tickets.find((t) => t.id === selectedId) ?? tickets[0] ?? null,
    [tickets, selectedId],
  );
  const activeTicketId = selected?.id ?? null;

  const markRead = useAction(markGuidanceReadAction);

  const sendFollowUp = useAction(sendGuidanceFollowUpAction, {
    onSuccess: () => {
      setReplyBody("");
      setReplyError(undefined);
      toast.success("Message sent");
      router.refresh();
    },
    onError: ({ error }) => {
      toast.error(firstError(error) ?? "Couldn't send message.");
    },
  });

  // Mark selected ticket read if it currently has unread staff replies.
  React.useEffect(() => {
    if (selected?.hasUnread) {
      markRead.execute({ ticketId: selected.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, selected?.hasUnread]);

  // Realtime subscription for student's guidance tickets and the active conversation thread.
  React.useEffect(() => {
    const ticketChannel = supabase
      .channel(`guidance-tickets:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "support_tickets",
          filter: `requester_id=eq.${userId}`,
        },
        () => {
          router.refresh();
        },
      )
      .subscribe();

    const messageChannel = activeTicketId
      ? supabase
          .channel(`guidance-messages:${activeTicketId}`)
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "ticket_messages",
              filter: `ticket_id=eq.${activeTicketId}`,
            },
            () => {
              router.refresh();
            },
          )
          .subscribe()
      : null;

    return () => {
      void supabase.removeChannel(ticketChannel);
      if (messageChannel) void supabase.removeChannel(messageChannel);
    };
  }, [supabase, userId, activeTicketId, router]);

  function handleSelectTicket(ticketId: string) {
    setSelectedId(ticketId);
    setReplyError(undefined);
  }

  function handleManualRefresh() {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => setIsRefreshing(false), 600);
  }

  function handleReplySubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected || sendFollowUp.isPending || selected.status === "closed") return;

    const parsed = replyGuidanceRequestSchema.safeParse({
      ticketId: selected.id,
      body: replyBody,
    });
    if (!parsed.success) {
      setReplyError(parsed.error.issues[0]?.message ?? "Write a message before sending.");
      return;
    }

    setReplyError(undefined);
    sendFollowUp.execute({ ticketId: selected.id, body: parsed.data.body });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Guidance &amp; Mentors</h1>
          <p className="text-muted-foreground text-sm">
            Connect with the Build-X support team for project guidance, technical assistance and
            mentorship.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button asChild>
            <Link href="/projects/new">
              <Plus className="size-4" aria-hidden /> New Guidance Request
            </Link>
          </Button>
        </div>
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="Need a little guidance?"
          description="Reach out to the Build-X support team for help with your projects, technical challenges or innovation journey."
          action={
            <Button asChild>
              <Link href="/projects/new">
                <Plus className="size-4" aria-hidden /> Create Guidance Request
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Request history */}
          <section aria-label="Guidance request history" className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight">
                Your requests ({tickets.length})
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                className="h-8 px-2 text-xs"
              >
                <RefreshCw
                  className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                  aria-hidden
                />
                Refresh
              </Button>
            </div>

            <ul className="grid gap-3">
              {tickets.map((ticket) => {
                const isSelected = ticket.id === selected?.id;
                return (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectTicket(ticket.id)}
                      aria-current={isSelected ? "true" : undefined}
                      className={`bg-card w-full rounded-xl border p-4 text-left transition-colors ${
                        isSelected
                          ? "border-primary ring-primary/20 ring-2"
                          : "hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {ticket.hasUnread ? (
                            <span
                              className="bg-accent-brand size-2 shrink-0 rounded-full"
                              title="Unread response"
                            />
                          ) : null}
                          <p className="truncate text-sm font-semibold">{ticket.subject}</p>
                        </div>
                        <Badge variant={ticket.statusVariant}>{ticket.displayStatus}</Badge>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="outline">{ticket.category}</Badge>
                        {ticket.hasUnread ? <Badge variant="info">New reply</Badge> : null}
                      </div>

                      {ticket.preview ? (
                        <p className="text-muted-foreground mt-2 line-clamp-2 text-xs">
                          {ticket.preview}
                        </p>
                      ) : null}

                      <div className="text-muted-foreground mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span>Submitted {formatDateTime(ticket.createdAt)}</span>
                        <span>Updated {timeAgo(ticket.lastMessageAt)}</span>
                      </div>

                      <p className="text-primary mt-2 inline-flex items-center gap-1 text-xs font-medium">
                        <MessageSquare className="size-3.5" aria-hidden /> View Conversation
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Conversation panel */}
          <section aria-label="Guidance conversation" className="lg:col-span-7">
            {selected ? (
              <Card className="flex h-full flex-col">
                <CardHeader className="border-b pb-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-muted-foreground font-mono text-xs">
                          #{selected.number}
                        </span>
                        <Badge variant="outline">{selected.category}</Badge>
                        <Badge variant={selected.statusVariant}>{selected.displayStatus}</Badge>
                      </div>
                      <CardTitle className="text-lg">{selected.subject}</CardTitle>
                      <CardDescription>
                        Submitted {formatDateTime(selected.createdAt)} · Last activity{" "}
                        {formatDateTime(selected.lastMessageAt)}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-4 pt-4">
                  {!selected.hasStaffReply ? (
                    <div className="bg-muted/50 text-muted-foreground flex items-start gap-2.5 rounded-lg border border-dashed p-3 text-xs">
                      <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <p>
                        Your request has been submitted. The Build-X support team will respond as
                        soon as possible.
                      </p>
                    </div>
                  ) : null}

                  <div className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto pr-1">
                    {selected.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.isStudent ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                            msg.isStudent
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground border"
                          }`}
                        >
                          <p
                            className={`mb-1 text-xs font-medium ${
                              msg.isStudent ? "text-primary-foreground/80" : "text-muted-foreground"
                            }`}
                          >
                            {msg.isStudent ? "You" : msg.authorLabel}
                          </p>
                          <p className="break-words whitespace-pre-wrap">{msg.body}</p>
                        </div>
                        <span className="text-muted-foreground mt-1 px-1 text-[11px]">
                          {formatDateTime(msg.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {selected.status === "closed" ? (
                    <div className="bg-muted/40 text-muted-foreground mt-auto flex items-center gap-2 rounded-lg border p-3 text-xs">
                      <Lock className="size-4 shrink-0" aria-hidden />
                      <span>
                        This request is closed. Create a new guidance request if you need further
                        assistance.
                      </span>
                    </div>
                  ) : (
                    <form onSubmit={handleReplySubmit} className="mt-auto grid gap-2 border-t pt-4">
                      <label htmlFor="guidance-followup" className="text-xs font-medium">
                        Send a follow-up message
                      </label>
                      <Textarea
                        id="guidance-followup"
                        rows={3}
                        maxLength={4000}
                        value={replyBody}
                        onChange={(e) => {
                          setReplyBody(e.target.value);
                          if (replyError) setReplyError(undefined);
                        }}
                        placeholder="Add more details or reply to the Build-X support team…"
                        disabled={sendFollowUp.isPending}
                      />
                      {replyError ? (
                        <p role="alert" className="text-danger text-xs font-medium">
                          {replyError}
                        </p>
                      ) : null}
                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          size="sm"
                          disabled={sendFollowUp.isPending || !replyBody.trim()}
                        >
                          <Send className="size-3.5" aria-hidden />
                          {sendFollowUp.isPending ? "Sending…" : "Send"}
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
