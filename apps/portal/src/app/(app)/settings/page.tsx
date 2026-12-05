import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { getProfile } from "@buildx/db/queries/people";
import type { Metadata } from "next";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "My Profile",
};

export default async function Page() {
  const access = await requireAccess();
  const supabase = await createClient();
  const profile = await getProfile(supabase, access.userId);

  if (!profile) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold">Profile not found</h1>
        <p className="mt-2 text-sm text-gray-500">Your profile details are not available.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">My Profile</h1>
        <p className="mt-2 text-sm text-gray-500">View and update your student profile details.</p>
      </div>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <ProfileForm profile={profile} />
      </section>
    </main>
  );
}
