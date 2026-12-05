import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import { notFound } from "next/navigation";
import { UpvoteButton } from "./upvote-button";

/**
 * Landing page for the public site's "Upvote" link (buildxsvce.me → app.buildxsvce.me/projects/:id/upvote).
 * The vote is a POST from this page (a GET link must never mutate state).
 */
export default async function UpvotePage({ params }: PageProps<"/projects/[id]/upvote">) {
  const { id } = await params;
  const access = await requireAccess({ next: `/projects/${id}/upvote` });
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id, title, tagline, slug, upvote_count")
    .eq("id", id)
    .in("status", ["published", "featured"])
    .maybeSingle();
  if (!project) notFound();
  const { data: mine } = await supabase
    .from("project_upvotes")
    .select("id")
    .eq("project_id", id)
    .eq("profile_id", access.userId)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-md py-10">
      <Card>
        <CardHeader>
          <CardTitle>{project.title}</CardTitle>
          <CardDescription>{project.tagline}</CardDescription>
        </CardHeader>
        <CardContent>
          <UpvoteButton
            projectId={project.id}
            initialCount={project.upvote_count}
            initialUpvoted={!!mine}
            backHref={`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/projects/${project.slug}`}
          />
        </CardContent>
      </Card>
    </div>
  );
}
