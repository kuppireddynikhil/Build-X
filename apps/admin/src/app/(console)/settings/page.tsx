import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  await requirePermission("settings:write");
  return (
    <PlaceholderPage
      title="Settings"
      description="Platform-wide settings."
      team="admin"
      issue="ADMIN-51"
      capabilities={[
        "platform_settings editor (branding, SLA hours, review rubric)",
        "Review rubric versions",
        "Maintenance mode banner",
      ]}
    />
  );
}
