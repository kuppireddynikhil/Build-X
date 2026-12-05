import { requirePermission } from "@buildx/auth/server";
import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Roles & access" };

export default async function Page() {
  await requirePermission("roles:write");
  return (
    <PlaceholderPage
      title="Roles & access"
      description="Grant roles, scope them to departments, review the permission matrix."
      team="admin"
      issue="ADMIN-36"
      capabilities={[
        "Grant / revoke user_roles with department scope",
        "Permission matrix editor (role_permissions)",
        "Changes take effect on next token refresh (custom access token hook)",
        "Every change audited",
      ]}
    />
  );
}
