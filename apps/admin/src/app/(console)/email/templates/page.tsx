import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Email templates" };

export default async function Page() {
  await requirePermission("email:templates");
  return (
    <PlaceholderPage
      title="Email templates"
      description="Versioned transactional and marketing templates."
      team="admin"
      issue="ADMIN-41"
      capabilities={[
        "List registry templates (packages/email) + DB overrides",
        "Edit subject/body with versioning (email_template_versions)",
        "Live preview with PreviewProps",
        "Send test to yourself",
      ]}
    />
  );
}
