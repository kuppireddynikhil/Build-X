import { AccessProvider } from "@buildx/auth/react";
import { requireStaff } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { AdminShell } from "@/components/admin-shell";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const access = await requireStaff();
  const supabase = await createClient();
  const [{ data: profile }, { count: pendingReviews }, { count: openThreads }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", access.userId).maybeSingle(),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .in("status", ["submitted", "under_review"]),
    supabase
      .from("inbox_threads")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
  ]);

  return (
    <AccessProvider access={access}>
      <AdminShell
        user={{ id: access.userId, name: profile?.full_name ?? access.email, email: access.email }}
        badges={{ "/approvals": pendingReviews ?? 0, "/inbox": openThreads ?? 0 }}
      >
        {children}
      </AdminShell>
    </AccessProvider>
  );
}
