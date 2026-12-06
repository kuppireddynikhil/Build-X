"use client";

import { Button } from "@buildx/ui/components/button";
import { toast } from "@buildx/ui/components/sonner";
import { useAction } from "next-safe-action/hooks";
import { firstError } from "@/lib/action-errors";
import { cancelRegistrationAction, registerForEventAction } from "../actions";

export function EventRegistrationControls({
  eventId,
  status,
  canRegister,
  disabledReason,
}: {
  eventId: string;
  status: string | null;
  canRegister: boolean;
  disabledReason?: string;
}) {
  const register = useAction(registerForEventAction, {
    onSuccess: ({ data }) => {
      toast.success(
        data?.status === "waitlisted"
          ? "Added to the waitlist"
          : "You're registered for this event!",
      );
    },
    onError: ({ error }) => toast.error(firstError(error) ?? "Registration failed."),
  });

  const cancel = useAction(cancelRegistrationAction, {
    onSuccess: () => toast.success("Registration cancelled"),
    onError: ({ error }) => toast.error(firstError(error) ?? "Couldn't cancel registration."),
  });

  if (status === "attended") {
    return <p className="text-success text-sm font-medium">Checked in / attended</p>;
  }

  if (status === "registered" || status === "waitlisted") {
    return (
      <Button
        type="button"
        variant="outline"
        disabled={cancel.isPending}
        onClick={() => cancel.execute({ eventId })}
      >
        {cancel.isPending ? "Cancelling…" : "Cancel registration"}
      </Button>
    );
  }

  if (!canRegister) {
    return disabledReason ? (
      <p className="text-muted-foreground text-sm">{disabledReason}</p>
    ) : null;
  }

  return (
    <Button
      type="button"
      disabled={register.isPending}
      onClick={() => register.execute({ eventId })}
    >
      {register.isPending ? "Registering…" : "Register for Event"}
    </Button>
  );
}
