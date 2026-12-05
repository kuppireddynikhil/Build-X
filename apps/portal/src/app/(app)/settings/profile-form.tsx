"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "@buildx/ui/components/sonner";
import { updateProfileAction } from "./actions";

type Profile = {
  full_name: string | null;
  handle: string | null;
  bio: string | null;
  graduation_year: number | null;
  github_url: string | null;
  linkedin_url: string | null;
  open_to_collab: boolean | null;
};

export function ProfileForm({ profile }: { profile: Profile }) {
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [handle, setHandle] = useState(profile.handle ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [graduationYear, setGraduationYear] = useState(String(profile.graduation_year ?? ""));
  const [githubUrl, setGithubUrl] = useState(profile.github_url ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url ?? "");
  const [openToCollab, setOpenToCollab] = useState(profile.open_to_collab ?? false);
  const [saving, setSaving] = useState(false);

  const { executeAsync } = useAction(updateProfileAction);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);

    try {
      const result = await executeAsync({
        fullName,
        handle,
        bio,
        graduationYear: Number(graduationYear),
        githubUrl,
        linkedinUrl,
        openToCollab,
      });

      if (result?.data?.success) {
        toast.success("Profile updated successfully!");
      } else {
        toast.error("Unable to update profile. Please check your details.");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-1 block text-sm font-medium">Full Name</label>
        <input
          className={inputClass}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          minLength={2}
          maxLength={100}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Username</label>
        <input
          className={inputClass}
          value={handle}
          onChange={(e) => setHandle(e.target.value.toLowerCase())}
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
        />
        <p className="mt-1 text-xs text-gray-500">Use lowercase letters, numbers and hyphens.</p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Bio</label>
        <textarea
          className={inputClass}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Tell us about yourself..."
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Graduation Year</label>
        <input
          className={inputClass}
          type="number"
          value={graduationYear}
          onChange={(e) => setGraduationYear(e.target.value)}
          min={2000}
          max={2100}
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">GitHub URL</label>
        <input
          className={inputClass}
          type="url"
          value={githubUrl}
          onChange={(e) => setGithubUrl(e.target.value)}
          placeholder="https://github.com/username"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">LinkedIn URL</label>
        <input
          className={inputClass}
          type="url"
          value={linkedinUrl}
          onChange={(e) => setLinkedinUrl(e.target.value)}
          placeholder="https://linkedin.com/in/username"
        />
      </div>

      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={openToCollab}
          onChange={(e) => setOpenToCollab(e.target.checked)}
          className="h-4 w-4"
        />
        Open to collaboration
      </label>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </form>
  );
}
