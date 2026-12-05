"use client";

import { Button } from "@buildx/ui/components/button";
import { useAction } from "next-safe-action/hooks";
import { firstError } from "@/lib/action-errors";
import { respondInviteAction } from "./actions";

export function InviteResponse({ token }: { token: string }) {
  const { execute, result, isPending } = useAction(respondInviteAction);
  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <Button disabled={isPending} onClick={() => execute({ token, accept: true })}>
          Accept invite
        </Button>
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => execute({ token, accept: false })}
        >
          Decline
        </Button>
      </div>
      {result.serverError ? (
        <p role="alert" className="text-danger text-sm">
          {firstError(result)}
        </p>
      ) : null}
    </div>
  );
}
