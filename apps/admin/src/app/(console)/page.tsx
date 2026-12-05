import { requirePermission } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { ChartCard } from "@buildx/ui/blocks/chart-card";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { StatCard } from "@buildx/ui/blocks/stat-card";
import { statusLabel } from "@buildx/ui/blocks/status-badge";
import {
  AlarmClock,
  ClipboardCheck,
  FolderKanban,
  GraduationCap,
  Inbox,
  LifeBuoy,
  Rocket,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };

type Stats = {
  students: number;
  projects: number;
  pendingReview: number;
  published: number;
  slaBreaches: number;
  openTickets: number;
  unreadInbox: number;
  byStatus: Record<string, number>;
  byDepartment: { code: string; name: string; projects: number; published: number }[];
  registrations: { week: string; count: number }[];
};

export default async function DashboardPage() {
  await requirePermission("dashboard:read");
  const { data } = await (await createClient()).rpc("admin_dashboard_stats");
  const s = (data ?? {}) as Partial<Stats>;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Dashboard"
        description="Live overview of BuildX across all departments you can access."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Students" value={s.students ?? 0} icon={GraduationCap} />
        <StatCard label="Projects" value={s.projects ?? 0} icon={FolderKanban} />
        <StatCard
          label="Awaiting review"
          value={s.pendingReview ?? 0}
          icon={ClipboardCheck}
          hint={s.slaBreaches ? `${s.slaBreaches} past 72h SLA` : "All within SLA"}
        />
        <StatCard label="Published" value={s.published ?? 0} icon={Rocket} />
        <StatCard label="SLA breaches" value={s.slaBreaches ?? 0} icon={AlarmClock} />
        <StatCard label="Open tickets" value={s.openTickets ?? 0} icon={LifeBuoy} />
        <StatCard label="Open inbox threads" value={s.unreadInbox ?? 0} icon={Inbox} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Projects by department"
          data={s.byDepartment ?? []}
          xKey="code"
          series={[
            { key: "projects", label: "All projects" },
            { key: "published", label: "Published" },
          ]}
        />
        <ChartCard
          title="New sign-ups per week"
          type="area"
          data={s.registrations ?? []}
          xKey="week"
          series={[{ key: "count", label: "Sign-ups" }]}
        />
        <ChartCard
          title="Pipeline"
          description="Projects by status"
          data={Object.entries(s.byStatus ?? {}).map(([status, n]) => ({
            status: statusLabel(status),
            count: n,
          }))}
          xKey="status"
          series={[{ key: "count", label: "Projects" }]}
        />
      </div>
    </div>
  );
}
