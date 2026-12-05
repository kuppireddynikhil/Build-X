import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { EmptyState } from "@buildx/ui/blocks/states";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import { MailX } from "lucide-react";
import type { Metadata } from "next";
import { InviteResponse } from "./invite-response";

export const metadata: Metadata = { title: "Team invite" };

export default async function InvitePage({ params }: PageProps<"/invites/[token]">) {
  const { token } = await params;
  const access = await requireAccess({ next: `/invites/${token}` });
  const supabase = await createClient();
  // RLS only returns invites addressed to the signed-in user's email.
  const { data: invite } = await supabase
    .from("team_invites")
    .select("id, status, expires_at, email, team_id, project_id")
    .eq("token", token)
    .maybeSingle();

  if (!invite || invite.email !== access.email) {
    return (
      <EmptyState
        icon={MailX}
        title="Invite not found"
        description={`This invite doesn't exist or was sent to a different address. You're signed in as ${access.email}.`}
      />
    );
  }
  const [{ data: team }, { data: project }] = await Promise.all([
    supabase.from("teams").select("name").eq("id", invite.team_id).maybeSingle(),
    invite.project_id
      ? supabase.from("projects").select("title, tagline").eq("id", invite.project_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const expired = new Date(invite.expires_at) < new Date();

  return (
    <div className="mx-auto max-w-md py-10">
      <Card>
        <CardHeader>
          <CardTitle>Join {team?.name ?? "a team"}</CardTitle>
          <CardDescription>
            {project
              ? `You've been invited to build “${project.title}” — ${project.tagline}`
              : "You've been invited to join a BuildX team."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {invite.status !== "pending" || expired ? (
            <p className="text-muted-foreground text-sm">
              This invite is {expired && invite.status === "pending" ? "expired" : invite.status}.
            </p>
          ) : (
            <InviteResponse token={token} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
