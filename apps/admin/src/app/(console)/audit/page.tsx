import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Audit log" };

export default async function Page() {
  await requirePermission("audit:read");
  return (
    <PlaceholderPage
      title="Audit log"
      description="Immutable record of every privileged action."
      team="admin"
      issue="ADMIN-46"
      capabilities={[
        "Filter by actor, action, entity, date",
        "Before/after diff viewer",
        "Export for compliance",
      ]}
    />
  );
}
