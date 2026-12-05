import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Integrations" };

export default async function Page() {
  await requirePermission("integrations:write");
  return (
    <PlaceholderPage
      title="Integrations"
      description="Outbound webhooks and third-party connections."
      team="admin"
      issue="ADMIN-47"
      capabilities={[
        "Webhook endpoints with signing secrets (webhook_endpoints)",
        "Delivery log + retry (outbox topic webhook)",
        "GitHub / Google Workspace connections",
      ]}
    />
  );
}
