"use client";

import { ConfirmDialog } from "@buildx/ui/blocks/confirm-dialog";
import { Button } from "@buildx/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import { FormField } from "@buildx/ui/components/form-field";
import { Input, Textarea } from "@buildx/ui/components/input";
import { toast } from "@buildx/ui/components/sonner";
import { useAction } from "next-safe-action/hooks";
import { useRef } from "react";
import { issueCertificatesAction, revokeCertificateAction } from "./actions";

const selectClass = "h-9 w-full rounded-md border bg-background px-3 text-sm shadow-xs";
const msg = (e: { serverError?: string }) => e.serverError ?? "Check the form and try again.";

export function IssueForm({
  templates,
  events,
}: {
  templates: { id: string; name: string }[];
  events: { id: string; title: string }[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const { execute, isPending } = useAction(issueCertificatesAction, {
    onSuccess: ({ data }) => {
      toast.success(
        `Queued ${data?.queued} certificates. Recipients are emailed as each one is generated.`,
      );
      if (data?.missing.length)
        toast.warning(
          `${data.missing.length} emails aren't BuildX users: ${data.missing.slice(0, 5).join(", ")}`,
        );
      formRef.current?.reset();
    },
    onError: ({ error }) => toast.error(msg(error)),
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Issue certificates</CardTitle>
        <CardDescription>
          Paste recipient emails (one per line or comma separated). Generation runs in the
          background.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={formRef}
          className="grid gap-4 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            execute({
              templateId: String(fd.get("templateId")),
              title: String(fd.get("title")),
              eventId: String(fd.get("eventId") || "") || undefined,
              attachPdf: fd.get("attachPdf") === "on",
              recipientEmails: String(fd.get("emails"))
                .split(/[\s,;]+/)
                .map((x) => x.trim())
                .filter(Boolean),
            });
          }}
        >
          <FormField id="templateId" label="Template">
            <select name="templateId" className={selectClass} required>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="eventId" label="Event (optional)">
            <select name="eventId" className={selectClass} defaultValue="">
              <option value="">None</option>
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="title" label="Certificate title" className="md:col-span-2">
            <Input name="title" placeholder="Winner — BuildX Demo Day 2026" required />
          </FormField>
          <FormField id="emails" label="Recipients" className="md:col-span-2">
            <Textarea name="emails" rows={4} required />
          </FormField>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="attachPdf" className="size-4" /> Attach PDF to the email
          </label>
          <div className="flex justify-end md:col-span-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Queuing…" : "Issue certificates"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function RevokeButton({ certificateId }: { certificateId: string }) {
  const { executeAsync } = useAction(revokeCertificateAction);
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="ghost" className="text-danger">
          Revoke
        </Button>
      }
      title="Revoke this certificate?"
      description="The public verification page will show it as revoked. This can't be undone."
      confirmLabel="Revoke"
      destructive
      onConfirm={async () => {
        const reason = window.prompt("Reason for revoking (shown in the audit log)")?.trim();
        if (!reason || reason.length < 3) return void toast.error("A reason is required.");
        const res = await executeAsync({ certificateId, reason });
        if (res?.serverError) toast.error(res.serverError);
        else toast.success("Certificate revoked.");
      }}
    />
  );
}
