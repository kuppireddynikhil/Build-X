import { requireAccess } from "@buildx/auth/server";
import { getProfile, listDepartments } from "@buildx/db/queries/people";
import { createClient } from "@buildx/db/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const access = await requireAccess({ next: "/onboarding" });
  const supabase = await createClient();
  const [profile, departments] = await Promise.all([
    getProfile(supabase, access.userId),
    listDepartments(supabase),
  ]);
  if (profile?.onboarded_at) redirect("/");
  const suggestedHandle =
    access.email
      .split("@")[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9-]/g, "-") ?? "";

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Welcome to BuildX 👋</CardTitle>
          <CardDescription>
            Set up your maker profile. You can change everything later in Settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm
            departments={departments.map((d) => ({ id: d.id, label: `${d.code} — ${d.name}` }))}
            defaults={{
              fullName: profile?.full_name ?? "",
              handle: profile?.handle ?? suggestedHandle,
            }}
          />
        </CardContent>
      </Card>
    </main>
  );
}
