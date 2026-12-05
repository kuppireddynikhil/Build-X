"use server";

import { audit } from "@buildx/auth/server";
import { authActionClient } from "@buildx/auth/actions";
import { createClient } from "@buildx/db/server";
import { AppError } from "@buildx/utils";
import { respondInviteSchema } from "@buildx/validators";
import { redirect } from "next/navigation";

export const respondInviteAction = authActionClient
  .metadata({ actionName: "team.respondInvite" })
  .inputSchema(respondInviteSchema)
  .action(async ({ parsedInput, ctx: { access } }) => {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("respond_team_invite", {
      p_token: parsedInput.token,
      p_accept: parsedInput.accept,
    });
    if (error) throw new AppError("VALIDATION", error.message);
    await audit({
      access,
      action: parsedInput.accept ? "team.invite_accepted" : "team.invite_declined",
      entityType: "team",
      entityId: data.team_id,
    });
    redirect(parsedInput.accept && data.project_id ? `/projects/${data.project_id}` : "/projects");
  });
