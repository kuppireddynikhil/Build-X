import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Departments" };

export default async function Page() {
  await requirePermission("departments:read");
  return (
    <PlaceholderPage
      title="Departments"
      description="Departments, academic years and allowed email domains."
      team="admin"
      issue="ADMIN-35"
      capabilities={[
        "CRUD departments (departments:write)",
        "Academic years",
        "Allowed email domains (settings:write) — enforced by the Before-User-Created hook",
        "External invites for guests/partners",
      ]}
    />
  );
}
