"use client";

import type { ApprovalRow } from "@buildx/db/queries/projects";
import { DataTable } from "@buildx/ui/blocks/data-table";
import { StatusBadge, statusLabel } from "@buildx/ui/blocks/status-badge";
import { Badge } from "@buildx/ui/components/badge";
import { hoursBetween, timeAgo } from "@buildx/utils";
import { PROJECT_STATUSES } from "@buildx/validators";
import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";

const SLA_HOURS = 72;

const columns: ColumnDef<ApprovalRow, unknown>[] = [
  {
    accessorKey: "title",
    header: "Project",
    cell: ({ row }) => (
      <div className="min-w-0">
        <p className="truncate font-medium">{row.original.title}</p>
        <p className="text-muted-foreground truncate text-xs">
          {row.original.owner ?? "—"} · <span className="capitalize">{row.original.kind}</span>
        </p>
      </div>
    ),
  },
  {
    accessorKey: "department",
    header: "Dept",
    enableSorting: false,
    cell: ({ row }) => row.original.department ?? "—",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "submitted_at",
    header: "Submitted",
    cell: ({ row }) => {
      const at = row.original.submitted_at;
      if (!at) return <span className="text-muted-foreground">—</span>;
      const waiting = ["submitted", "under_review"].includes(row.original.status)
        ? hoursBetween(at, new Date())
        : 0;
      return (
        <span className="flex items-center gap-2">
          {timeAgo(at)}
          {waiting > SLA_HOURS ? <Badge variant="danger">SLA</Badge> : null}
        </span>
      );
    },
  },
];

export function ApprovalsTable({
  data,
  rowCount,
  departments,
}: {
  data: ApprovalRow[];
  rowCount: number;
  departments: { label: string; value: string }[];
}) {
  const router = useRouter();
  return (
    <DataTable
      tableId="admin-approvals"
      columns={columns}
      data={data}
      rowCount={rowCount}
      getRowId={(r) => r.id}
      searchPlaceholder="Search project titles…"
      onRowClick={(r) => router.push(`/approvals/${r.id}`)}
      emptyTitle="Review queue is empty 🎉"
      facets={[
        {
          key: "status",
          title: "Status",
          options: PROJECT_STATUSES.map((s) => ({ label: statusLabel(s), value: s })),
        },
        { key: "department", title: "Department", options: departments },
      ]}
    />
  );
}
