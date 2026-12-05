import { listDepartments } from "@buildx/db/queries/people";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import type { Metadata } from "next";
import { NewProjectForm } from "./new-project-form";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  const departments = await listDepartments(await createClient());
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="New project"
        description="Saved as a draft. Submit it for review when it's ready — reviewers see exactly what you enter here."
        breadcrumbs={[{ label: "My projects", href: "/projects" }, { label: "New" }]}
      />
      <NewProjectForm
        departments={departments.map((d) => ({ id: d.id, label: `${d.code} — ${d.name}` }))}
      />
    </div>
  );
}
