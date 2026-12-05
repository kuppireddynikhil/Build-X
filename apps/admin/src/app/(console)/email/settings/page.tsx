import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Email settings" };

export default async function Page() {
  await requirePermission("email:settings");
  return (
    <PlaceholderPage
      title="Email settings"
      description="Sender identities, suppressions and DNS health."
      team="admin"
      issue="ADMIN-42"
      capabilities={[
        "Sender identities (from mail.buildxsvce.me, reply-to @buildxsvce.me)",
        "Suppression list management",
        "DNS checks: SPF, DKIM, DMARC, MX (see docs/email-setup.md)",
        "Inbound routing status (Cloudflare worker heartbeat)",
      ]}
    />
  );
}
