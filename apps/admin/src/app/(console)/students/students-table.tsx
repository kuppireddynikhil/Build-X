"use client";

import type { StudentRow } from "@buildx/db/queries/people";
import { DataTable } from "@buildx/ui/blocks/data-table";
import { Badge } from "@buildx/ui/components/badge";
import { formatDate } from "@buildx/utils";
import type { ColumnDef } from "@tanstack/react-table";

const columns: ColumnDef<StudentRow, unknown>[] = [
  {
    accessorKey: "full_name",
    header: "Name",
    cell: ({ row }) => (
      <div className="min-w-0">
        <p className="truncate font-medium">{row.original.full_name ?? "—"}</p>
        <p className="text-muted-foreground truncate text-xs">{row.original.email}</p>
      </div>
    ),
  },
  {
    accessorKey: "department",
    header: "Dept",
    enableSorting: false,
    cell: ({ row }) => row.original.department ?? "—",
  },
  { accessorKey: "roll_number", header: "Roll no.", enableSorting: false },
  { accessorKey: "graduation_year", header: "Batch" },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => (
      <Badge
        variant={
          row.original.status === "active"
            ? "success"
            : row.original.status === "suspended"
              ? "danger"
              : "muted"
        }
        className="capitalize"
      >
        {row.original.status}
      </Badge>
    ),
  },
  {
    accessorKey: "onboarded_at",
    header: "Onboarded",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.onboarded_at ? (
        formatDate(row.original.onboarded_at)
      ) : (
        <span className="text-muted-foreground">Not yet</span>
      ),
  },
  {
    accessorKey: "created_at",
    header: "Joined",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
];

export function StudentsTable({
  data,
  rowCount,
  departments,
}: {
  data: StudentRow[];
  rowCount: number;
  departments: { label: string; value: string }[];
}) {
  return (
    <DataTable
      tableId="admin-students"
      columns={columns}
      data={data}
      rowCount={rowCount}
      getRowId={(r) => r.id}
      searchPlaceholder="Search name, email or roll number…"
      facets={[
        { key: "department", title: "Department", options: departments },
        {
          key: "status",
          title: "Status",
          options: [
            { label: "Active", value: "active" },
            { label: "Pending", value: "pending" },
            { label: "Suspended", value: "suspended" },
          ],
        },
      ]}
      // TODO(admin): bulk actions (suspend, assign mentor, export) + student detail drawer + impersonation (students:impersonate).
    />
  );
}
