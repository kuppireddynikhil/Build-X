"use client";

import { RichTextEditor } from "@buildx/ui/blocks/rich-text-editor";
import { Button } from "@buildx/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@buildx/ui/components/card";
import { toast } from "@buildx/ui/components/sonner";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { replyToThreadAction, setThreadStatusAction } from "../actions";

const selectClass = "h-9 rounded-md border bg-background px-3 text-sm shadow-xs";

export function ThreadStatusSelect({
  threadId,
  status,
}: {
  threadId: string;
  status: "open" | "pending" | "closed";
}) {
  const { execute, isPending } = useAction(setThreadStatusAction, {
    onError: ({ error }) => toast.error(error.serverError ?? "Could not update."),
  });
  return (
    <select
      aria-label="Thread status"
      className={selectClass}
      defaultValue={status}
      disabled={isPending}
      onChange={(e) => execute({ threadId, status: e.target.value as typeof status })}
    >
      <option value="open">Open</option>
      <option value="pending">Pending (waiting on them)</option>
      <option value="closed">Closed</option>
    </select>
  );
}

export function ReplyBox({
  threadId,
  identities,
  defaultIdentityId,
}: {
  threadId: string;
  identities: { id: string; label: string }[];
  defaultIdentityId: string;
}) {
  const [html, setHtml] = useState("");
  const [identityId, setIdentityId] = useState(defaultIdentityId);
  const [editorKey, setEditorKey] = useState(0);
  const { execute, isPending } = useAction(replyToThreadAction, {
    onSuccess: () => {
      toast.success("Reply queued for delivery.");
      setHtml("");
      setEditorKey((k) => k + 1);
    },
    onError: ({ error }) => toast.error(error.serverError ?? "Write a reply first."),
  });
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">Reply</CardTitle>
        <select
          aria-label="Send as"
          className={selectClass}
          value={identityId}
          onChange={(e) => setIdentityId(e.target.value)}
        >
          {identities.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label}
            </option>
          ))}
        </select>
      </CardHeader>
      <CardContent className="grid gap-3">
        <RichTextEditor
          key={editorKey}
          value={html}
          onChange={setHtml}
          placeholder="Write your reply…"
        />
        <div className="flex justify-end">
          <Button
            disabled={isPending || !html.replace(/<[^>]+>/g, "").trim()}
            onClick={() => execute({ threadId, identityId, bodyHtml: html, cc: [] })}
          >
            {isPending ? "Sending…" : "Send reply"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
