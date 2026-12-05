import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Broadcasts" };

export default async function Page() {
  await requirePermission("email:broadcast");
  return (
    <PlaceholderPage
      title="Broadcasts"
      description="Bulk email to audiences with unsubscribe + suppression handling."
      team="admin"
      issue="ADMIN-40"
      capabilities={[
        "Audience builder (role, department, batch)",
        "Template picker + preview + test send",
        "Queue via pgmq broadcasts → jobs worker (rate limited)",
        "Delivery stats from email_events",
      ]}
    />
  );
}
