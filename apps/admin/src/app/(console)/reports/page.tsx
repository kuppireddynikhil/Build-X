import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reports" };

export default async function Page() {
  await requirePermission("reports:read");
  return (
    <PlaceholderPage
      title="Reports"
      description="Exports and trends for CSM, HoDs and the principal."
      team="admin"
      issue="ADMIN-30"
      capabilities={[
        "Department scorecards (projects, published, avg review score)",
        "Review SLA report from project_status_history",
        "CSV / PDF export for NAAC & NBA evidence",
        "Scheduled monthly report email (pg_cron + outbox)",
      ]}
    />
  );
}
