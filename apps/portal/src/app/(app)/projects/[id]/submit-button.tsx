"use client";

import { ConfirmDialog } from "@buildx/ui/blocks/confirm-dialog";
import { Button } from "@buildx/ui/components/button";
import { toast } from "@buildx/ui/components/sonner";
import { useAction } from "next-safe-action/hooks";
import { firstError } from "@/lib/action-errors";
import { submitProjectAction } from "../actions";

export function SubmitProjectButton({
  projectId,
  resubmit,
}: {
  projectId: string;
  resubmit?: boolean;
}) {
  const { executeAsync, isPending } = useAction(submitProjectAction);
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" disabled={isPending}>
          {resubmit ? "Resubmit" : "Submit for review"}
        </Button>
      }
      title={resubmit ? "Resubmit for review?" : "Submit for review?"}
      description="You won't be able to edit the project while it's being reviewed. Reviewers are notified immediately."
      confirmLabel={resubmit ? "Resubmit" : "Submit"}
      onConfirm={async () => {
        const res = await executeAsync({ projectId });
        if (res?.data) toast.success("Submitted! We'll email you when a reviewer picks it up.");
        else toast.error(firstError(res) ?? "Could not submit the project.");
      }}
    />
  );
}
