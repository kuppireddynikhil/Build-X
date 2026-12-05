import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Teams" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Teams"
      description="Your teams, members and pending invites."
      team="portal"
      issue="PORTAL-21"
      capabilities={[
        "List teams via team_members (RLS)",
        "Invite / remove members (inviteTeammatesSchema)",
        "Pending invites with resend + revoke",
        "Leave team",
      ]}
    />
  );
}
