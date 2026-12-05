import { requirePermission } from "@buildx/auth/server";
import { listDepartments } from "@buildx/db/queries/people";
import { listProjectsForAdmin } from "@buildx/db/queries/projects";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { parseTableParams } from "@buildx/utils";
import type { Metadata } from "next";
import { ApprovalsTable } from "./approvals-table";

export const metadata: Metadata = { title: "Approvals" };

export default async function ApprovalsPage({ searchParams }: PageProps<"/approvals">) {
  await requirePermission("projects:review");
  const raw = await searchParams;
  // Default view: the review queue.
  const params = parseTableParams(raw.status ? raw : { ...raw, status: "submitted,under_review" }, [
    "department",
    "status",
  ]);
  const supabase = await createClient();
  const [{ items, total }, departments] = await Promise.all([
    listProjectsForAdmin(supabase, params),
    listDepartments(supabase),
  ]);
  return (
    <div>
      <PageHeader
        title="Approvals"
        description="Review queue. Submissions older than 72 hours breach the SLA and alert reviewers."
      />
      <ApprovalsTable
        data={items}
        rowCount={total}
        departments={departments.map((d) => ({ label: d.code, value: d.id }))}
      />
    </div>
  );
}
