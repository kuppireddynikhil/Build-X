import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tickets" };

export default async function Page() {
  await requirePermission("tickets:read");
  return (
    <PlaceholderPage
      title="Tickets"
      description="Support tickets from the portal, email and the public contact form."
      team="admin"
      issue="ADMIN-44"
      capabilities={[
        "Queue with SLA timers (sla_due_at)",
        "Assign, prioritise, internal notes",
        "Reply via shared inbox identity",
        "Auto-create from support@ inbound email",
      ]}
    />
  );
}
