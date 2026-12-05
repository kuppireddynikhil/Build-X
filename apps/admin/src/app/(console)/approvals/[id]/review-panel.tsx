"use client";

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
import type { ReviewDecision } from "@buildx/validators";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { publishProjectAction, startReviewAction, submitReviewAction } from "../actions";

function errMsg(e: { serverError?: string; validationErrors?: unknown }) {
  if (e.serverError) return e.serverError;
  const v = e.validationErrors as Record<string, { _errors?: string[] }> | undefined;
  return (
    Object.values(v ?? {}).find((x) => x?._errors?.length)?._errors?.[0] ?? "Something went wrong."
  );
}

export function StartReviewButton({ projectId }: { projectId: string }) {
  const { execute, isPending } = useAction(startReviewAction, {
    onSuccess: () => toast.success("Review started — it's assigned to you."),
    onError: ({ error }) => toast.error(errMsg(error)),
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>New submission</CardTitle>
        <CardDescription>
          Pick it up to start scoring. The team is notified that review has begun.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button className="w-full" disabled={isPending} onClick={() => execute({ projectId })}>
          Start review
        </Button>
      </CardContent>
    </Card>
  );
}

export function ReviewForm({
  projectId,
  criteria,
  canApprove,
}: {
  projectId: string;
  criteria: { key: string; label: string; max: number; weight: number }[];
  canApprove: boolean;
}) {
  const [scores, setScores] = useState<Record<string, number>>({});
  const [decision, setDecision] = useState<ReviewDecision>("approve");
  const { execute, isPending } = useAction(submitReviewAction, {
    onSuccess: ({ data }) =>
      toast.success(
        data?.finalized
          ? `Review saved (${data.total}/100).`
          : `Recommendation saved (${data?.total}/100). An approver will finalise it.`,
      ),
    onError: ({ error }) => toast.error(errMsg(error)),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review</CardTitle>
        <CardDescription>
          {canApprove
            ? "Your decision is final."
            : "You can request changes; approve/reject is recorded as a recommendation."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            execute({
              projectId,
              decision,
              scores: criteria.map((c) => ({ criterionKey: c.key, score: scores[c.key] ?? -1 })),
              feedback: String(fd.get("feedback") ?? "") || undefined,
              requiredChanges: String(fd.get("requiredChanges") ?? "")
                .split("\n")
                .map((x) => x.trim())
                .filter(Boolean),
            });
          }}
        >
          {criteria.map((c) => (
            <FormField
              key={c.key}
              id={`score-${c.key}`}
              label={`${c.label} (0–${c.max}, weight ${Math.round(c.weight * 100)}%)`}
            >
              <Input
                type="number"
                min={0}
                max={c.max}
                required
                value={scores[c.key] ?? ""}
                onChange={(e) => setScores((s) => ({ ...s, [c.key]: Number(e.target.value) }))}
              />
            </FormField>
          ))}
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Decision</legend>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["approve", "Approve"],
                  ["request_revision", "Request changes"],
                  ["reject", "Reject"],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={
                    decision === value
                      ? value === "reject"
                        ? "destructive"
                        : "default"
                      : "outline"
                  }
                  aria-pressed={decision === value}
                  onClick={() => setDecision(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </fieldset>
          <FormField id="feedback" label="Feedback to the team">
            <Textarea name="feedback" rows={4} />
          </FormField>
          {decision === "request_revision" ? (
            <FormField id="requiredChanges" label="Required changes" description="One per line.">
              <Textarea name="requiredChanges" rows={3} />
            </FormField>
          ) : null}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : "Submit review"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function PublishControls({
  projectId,
  status,
}: {
  projectId: string;
  status: "approved" | "published";
}) {
  const { execute, isPending } = useAction(publishProjectAction, {
    onSuccess: () => toast.success("Live on buildxsvce.me"),
    onError: ({ error }) => toast.error(errMsg(error)),
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Showcase</CardTitle>
        <CardDescription>
          {status === "approved"
            ? "Approved and ready to go live."
            : "Published. Feature it on the home page?"}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {status === "approved" ? (
          <Button disabled={isPending} onClick={() => execute({ projectId, featured: false })}>
            Publish
          </Button>
        ) : null}
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => execute({ projectId, featured: true })}
        >
          {status === "approved" ? "Publish & feature" : "Feature"}
        </Button>
      </CardContent>
    </Card>
  );
}
