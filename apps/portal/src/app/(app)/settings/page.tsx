import { getUser, requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { ErrorState } from "@buildx/ui/blocks/states";
import { Button } from "@buildx/ui/components/button";
import type { Metadata } from "next";
import Link from "next/link";
import { env } from "@/env";
import { EditProfileForm } from "./edit-profile-form";

export const metadata: Metadata = { title: "Edit Profile" };

export default async function SettingsPage() {
  const access = await requireAccess();
  const supabase = await createClient();

  const [profileRes, skillsRes, selectedRes, authUser, claimsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, email, full_name, roll_number, handle, bio, github_url, linkedin_url, portfolio_url",
      )
      .eq("id", access.userId)
      .maybeSingle(),
    supabase.from("skills").select("id, name, slug").order("name"),
    supabase.from("profile_skills").select("skill_id").eq("profile_id", access.userId),
    getUser(),
    supabase.auth.getClaims(),
  ]);

  if (profileRes.error || skillsRes.error || selectedRes.error) {
    return (
      <div className="max-w-4xl">
        <PageHeader
          title="Edit Profile"
          description="Manage your personal information, skills and professional presence."
        />
        <ErrorState
          title="Couldn't load your profile"
          description="We ran into a database error while fetching your profile details."
          action={
            <Button asChild variant="outline">
              <Link href="/settings">Try again</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const profile = profileRes.data;
  if (!profile) {
    return (
      <div className="max-w-4xl">
        <PageHeader
          title="Edit Profile"
          description="Manage your personal information, skills and professional presence."
        />
        <ErrorState
          title="Profile not found"
          description="Your student profile record could not be located."
        />
      </div>
    );
  }

  const providers = Array.isArray(authUser?.app_metadata?.providers)
    ? (authUser.app_metadata.providers as string[])
    : (authUser?.identities?.map((i) => i.provider).filter(Boolean) ?? []);

  const amr = ((claimsRes.data?.claims as { amr?: Array<{ method?: string }> } | undefined)?.amr ??
    []) as Array<{ method?: string }>;
  const signedInWithPassword = amr.some((a) => a.method === "pwd" || a.method === "password");
  const passwordManagementEnabled =
    process.env.NODE_ENV !== "production" && env.ALLOW_DEV_PASSWORD_LOGIN === "true";

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Edit Profile"
        description="Manage your personal information, skills and professional presence."
      />
      <EditProfileForm
        email={profile.email}
        initialValues={{
          fullName: profile.full_name ?? "",
          rollNumber: profile.roll_number ?? "",
          handle: profile.handle ?? "",
          bio: profile.bio ?? "",
          skillIds: (selectedRes.data ?? []).map((r) => r.skill_id),
          githubUrl: profile.github_url ?? "",
          linkedinUrl: profile.linkedin_url ?? "",
          portfolioUrl: profile.portfolio_url ?? "",
        }}
        skills={skillsRes.data ?? []}
        security={{
          authProviders: [...new Set(providers)],
          signedInWithPassword,
          passwordManagementEnabled,
        }}
      />
    </div>
  );
}
