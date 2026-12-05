import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { eventsFor } from "@buildx/notifications";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import type { Metadata } from "next";
import { PreferencesTable } from "./preferences-table";

export const metadata: Metadata = { title: "Notification preferences" };

export default async function PreferencesPage() {
  const access = await requireAccess();
  const { data } = await (
    await createClient()
  )
    .from("notification_preferences")
    .select("event_type, in_app, email, digest")
    .eq("user_id", access.userId);
  const saved = new Map((data ?? []).map((p) => [p.event_type, p]));
  const rows = eventsFor("student").map(([key, def]) => {
    const s = saved.get(key);
    return {
      key,
      label: def.label,
      description: def.description,
      locked: !!def.locked,
      inApp: s?.in_app ?? def.defaults.inApp,
      email: s?.email ?? def.defaults.email,
      digest: s?.digest ?? def.defaults.digest,
    };
  });
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Notification preferences"
        description="Choose how BuildX reaches you. Security and account emails are always sent."
        breadcrumbs={[{ label: "Notifications", href: "/notifications" }, { label: "Preferences" }]}
      />
      <PreferencesTable rows={rows} />
    </div>
  );
}
