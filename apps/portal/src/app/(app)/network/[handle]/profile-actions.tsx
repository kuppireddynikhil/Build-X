"use client";

import { ConfirmDialog } from "@buildx/ui/blocks/confirm-dialog";
import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import { toast } from "@buildx/ui/components/sonner";
import type { MockConnectionStatus } from "../mock-data";
import { Check, UserCheck, UserPlus, X } from "lucide-react";
import * as React from "react";

export function ProfileActions({
  initialFollowers,
  following,
  initialFollowing,
  initialConnectionStatus,
}: {
  initialFollowers: number;
  following: number;
  initialFollowing: boolean;
  initialConnectionStatus: MockConnectionStatus;
}) {
  const [followers, setFollowers] = React.useState(initialFollowers);
  const [isFollowing, setIsFollowing] = React.useState(initialFollowing);
  const [connectionStatus, setConnectionStatus] = React.useState(initialConnectionStatus);

  function follow() {
    setIsFollowing(true);
    setFollowers((count) => count + 1);
    toast.success("You are now following this student.");
  }

  function unfollow() {
    setIsFollowing(false);
    setFollowers((count) => Math.max(0, count - 1));
    toast.success("You unfollowed this student.");
  }

  function sendConnectionRequest() {
    setConnectionStatus("outgoing-pending");
    toast.success("Connection request sent.");
  }

  function acceptConnectionRequest() {
    setConnectionStatus("connected");
    toast.success("Connection request accepted.");
  }

  function rejectConnectionRequest() {
    setConnectionStatus("none");
    toast.success("Connection request declined.");
  }

  const connectionLabel = {
    none: "Not connected",
    "outgoing-pending": "Request sent",
    "incoming-pending": "Request received",
    connected: "Connected",
  }[connectionStatus];

  return (
    <section
      aria-label="Student connection actions"
      className="bg-card shadow-card mt-5 flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div>
          <p className="text-xl font-semibold tabular-nums">{followers}</p>
          <p className="text-muted-foreground text-xs">Followers</p>
        </div>
        <div>
          <p className="text-xl font-semibold tabular-nums">{following}</p>
          <p className="text-muted-foreground text-xs">Following</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-sm">Connection</span>
          <Badge variant={connectionStatus === "connected" ? "success" : "muted"}>
            {connectionLabel}
          </Badge>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {isFollowing ? (
          <ConfirmDialog
            trigger={
              <Button variant="outline">
                <UserCheck aria-hidden /> Following
              </Button>
            }
            title="Unfollow this student?"
            description="You will no longer follow this student's updates."
            confirmLabel="Unfollow"
            onConfirm={unfollow}
          />
        ) : (
          <Button onClick={follow}>
            <UserPlus aria-hidden /> Follow
          </Button>
        )}
        {connectionStatus === "none" ? (
          <Button variant="secondary" onClick={sendConnectionRequest}>
            Connect
          </Button>
        ) : null}
        {connectionStatus === "outgoing-pending" ? (
          <Button variant="outline" disabled>
            Request sent
          </Button>
        ) : null}
        {connectionStatus === "incoming-pending" ? (
          <>
            <Button onClick={acceptConnectionRequest}>
              <Check aria-hidden /> Accept
            </Button>
            <Button variant="outline" onClick={rejectConnectionRequest}>
              <X aria-hidden /> Reject
            </Button>
          </>
        ) : null}
      </div>
    </section>
  );
}
