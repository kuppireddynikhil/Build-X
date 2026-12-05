"use client";

import { Button } from "@buildx/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import { FormField } from "@buildx/ui/components/form-field";
import { Input, Textarea } from "@buildx/ui/components/input";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { fieldError, firstError } from "@/lib/action-errors";
import { createProjectAction } from "../actions";

const selectClass =
  "h-10 w-full rounded-md border bg-background px-3 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-ring";

const list = (v: string) =>
  v
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

export function NewProjectForm({ departments }: { departments: { id: string; label: string }[] }) {
  const [kind, setKind] = useState<"solo" | "team">("solo");

  const { execute, result, isPending } = useAction(createProjectAction);

  const fe = (k: string) => fieldError(result, k);

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();

        const fd = new FormData(e.currentTarget);
        const s = (k: string) => String(fd.get(k) ?? "");

        execute({
          title: s("title"),
          tagline: s("tagline"),
          problem: s("problem") || undefined,
          solution: s("solution") || undefined,
          impact: s("impact") || undefined,
          departmentId: s("departmentId"),
          kind,
          repoUrl: s("repoUrl"),
          demoUrl: s("demoUrl"),
          videoUrl: s("videoUrl"),
          techStack: list(s("techStack")),
          inviteEmails: kind === "team" ? list(s("inviteEmails")) : [],
        });
      }}
    >
      {/* PROJECT BASICS */}
      <Card>
        <CardHeader>
          <CardTitle>Project Basics</CardTitle>
          <CardDescription>Introduce your project with a clear title and tagline.</CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5">
          <FormField
            id="title"
            label="Project Title"
            description="Give your project a meaningful name."
            error={fe("title")}
          >
            <Input
              name="title"
              required
              maxLength={100}
              placeholder="Example: College Bus Live Tracker"
            />
          </FormField>

          <FormField
            id="tagline"
            label="Project Tagline"
            description="Describe your project in one sentence. Max 160 characters."
            error={fe("tagline")}
          >
            <Input
              name="tagline"
              required
              maxLength={160}
              placeholder="Example: Real-time college bus tracking platform"
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="departmentId" label="Department" error={fe("departmentId")}>
              <select name="departmentId" className={selectClass} required defaultValue="">
                <option value="" disabled>
                  Select your department
                </option>

                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </FormField>

            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium">Project Ownership</legend>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={kind === "solo" ? "default" : "outline"}
                  size="sm"
                  aria-pressed={kind === "solo"}
                  onClick={() => setKind("solo")}
                >
                  Just Me
                </Button>

                <Button
                  type="button"
                  variant={kind === "team" ? "default" : "outline"}
                  size="sm"
                  aria-pressed={kind === "team"}
                  onClick={() => setKind("team")}
                >
                  Team Project
                </Button>
              </div>
            </fieldset>
          </div>

          {kind === "team" && (
            <FormField
              id="inviteEmails"
              label="Invite Teammates"
              description="Enter college email addresses separated by commas. Maximum 8."
              error={fe("inviteEmails")}
            >
              <Textarea
                name="inviteEmails"
                rows={3}
                placeholder="student1@college.edu, student2@college.edu"
              />
            </FormField>
          )}
        </CardContent>
      </Card>

      {/* PROJECT STORY */}
      <Card>
        <CardHeader>
          <CardTitle>Project Story</CardTitle>
          <CardDescription>Explain the purpose and value of your project.</CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5">
          <FormField
            id="problem"
            label="Problem Statement"
            description="What real-world problem are you trying to solve?"
            error={fe("problem")}
          >
            <Textarea name="problem" rows={4} placeholder="Describe the problem..." />
          </FormField>

          <FormField
            id="solution"
            label="Proposed Solution"
            description="How does your project solve this problem?"
            error={fe("solution")}
          >
            <Textarea name="solution" rows={4} placeholder="Explain your solution..." />
          </FormField>

          <FormField
            id="impact"
            label="Expected Impact"
            description="Who benefits from your project?"
            error={fe("impact")}
          >
            <Textarea name="impact" rows={3} placeholder="Describe the expected impact..." />
          </FormField>
        </CardContent>
      </Card>

      {/* LINKS AND TECHNOLOGIES */}
      <Card>
        <CardHeader>
          <CardTitle>Links & Technologies</CardTitle>
          <CardDescription>Share your project resources and technologies.</CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5">
          <FormField
            id="repoUrl"
            label="GitHub Repository"
            description="Link to your project's source code."
            error={fe("repoUrl")}
          >
            <Input name="repoUrl" type="url" placeholder="https://github.com/username/project" />
          </FormField>

          <FormField
            id="demoUrl"
            label="Live Demo"
            description="Link to your deployed application."
            error={fe("demoUrl")}
          >
            <Input name="demoUrl" type="url" placeholder="https://your-project.vercel.app" />
          </FormField>

          <FormField
            id="videoUrl"
            label="Demo Video"
            description="YouTube or Google Drive demonstration link."
            error={fe("videoUrl")}
          >
            <Input name="videoUrl" type="url" placeholder="https://youtube.com/..." />
          </FormField>

          <FormField
            id="techStack"
            label="Technology Stack"
            description="Separate technologies using commas."
            error={fe("techStack")}
          >
            <Input name="techStack" placeholder="Next.js, React, Supabase, Python" />
          </FormField>
        </CardContent>
      </Card>

      {/* ERROR MESSAGE */}
      {result.serverError ? (
        <p role="alert" className="text-danger text-sm font-medium">
          {firstError(result)}
        </p>
      ) : null}

      {/* SUBMIT */}
      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Creating Draft..." : "Create Project Draft"}
        </Button>
      </div>
    </form>
  );
}
