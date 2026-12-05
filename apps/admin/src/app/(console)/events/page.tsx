import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Events" };

export default async function Page() {
  await requirePermission("events:read");
  return (
    <PlaceholderPage
      title="Events"
      description="Hackathons, workshops, demo days."
      team="admin"
      issue="ADMIN-37"
      capabilities={[
        "Create/edit events (events:write)",
        "Registrations + waitlist + CSV export",
        "QR check-in (event_checkins)",
        "Issue participation certificates in one click",
      ]}
    />
  );
}
