"use client";

import { Button } from "@buildx/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@buildx/ui/components/card";
import { Textarea } from "@buildx/ui/components/input";
import { toast } from "@buildx/ui/components/sonner";
import { TICKET_STATUSES } from "@buildx/validators";
import { useAction } from "next-safe-action/hooks";
import * as React from "react";
import { replyToTicketAction, updateTicketStatusAction } from "../actions";

const selectClass = "h-9 rounded-md border bg-background px-3 text-sm shadow-xs";

export function TicketStatusControl({
  ticketId,
  status,
}: {
  ticketId: string;
  status: (typeof TICKET_STATUSES)[number];
}) {
  const { execute, isPending } = useAction(updateTicketStatusAction, {
    onSuccess: () => toast.success("Ticket status updated"),
    onError: ({ error }) => toast.error(error.serverError ?? "Couldn't update ticket status."),
  });

  return (
    <select
      aria-label="Ticket status"
      className={selectClass}
      value={status}
      disabled={isPending}
      onChange={(e) =>
        execute({ ticketId, status: e.target.value as (typeof TICKET_STATUSES)[number] })
      }
    >
      <option value="open">Open (Pending)</option>
      <option value="pending">Pending / Replied</option>
      <option value="resolved">Resolved</option>
      <option value="closed">Closed</option>
    </select>
  );
}

export function TicketReplyForm({
  ticketId,
  currentStatus,
}: {
  ticketId: string;
  currentStatus: (typeof TICKET_STATUSES)[number];
}) {
  const [body, setBody] = React.useState("");
  const [isInternal, setIsInternal] = React.useState(false);
  const [nextStatus, setNextStatus] = React.useState<(typeof TICKET_STATUSES)[number]>(
    currentStatus === "open" ? "pending" : currentStatus,
  );

  const { execute, isPending } = useAction(replyToTicketAction, {
    onSuccess: () => {
      setBody("");
      setIsInternal(false);
      toast.success(isInternal ? "Internal note saved" : "Reply sent to student");
    },
    onError: ({ error }) => toast.error(error.serverError ?? "Couldn't post message."),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Respond to ticket</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!body.trim() || isPending) return;
            execute({
              ticketId,
              body: body.trim(),
              isInternal,
              status: isInternal ? undefined : nextStatus,
            });
          }}
        >
          <Textarea
            rows={4}
            maxLength={4000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              isInternal
                ? "Add a private staff-only note (never visible to the student)…"
                : "Write a response to the student…"
            }
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                  className="size-4"
                />
                <span>Internal staff note (hidden from student)</span>
              </label>
              {!isInternal ? (
                <select
                  aria-label="Status after reply"
                  className={selectClass}
                  value={nextStatus}
                  onChange={(e) =>
                    setNextStatus(e.target.value as (typeof TICKET_STATUSES)[number])
                  }
                >
                  <option value="open">Keep Open</option>
                  <option value="pending">Mark Replied / Pending</option>
                  <option value="resolved">Mark Resolved</option>
                  <option value="closed">Mark Closed</option>
                </select>
              ) : null}
            </div>
            <Button type="submit" disabled={isPending || !body.trim()}>
              {isPending ? "Sending…" : isInternal ? "Save internal note" : "Send reply"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
