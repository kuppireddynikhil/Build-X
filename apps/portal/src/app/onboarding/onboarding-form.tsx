"use client";

import { Button } from "@buildx/ui/components/button";
import { FormField } from "@buildx/ui/components/form-field";
import { Input, Textarea } from "@buildx/ui/components/input";
import { useAction } from "next-safe-action/hooks";
import { fieldError, firstError } from "@/lib/action-errors";
import { completeOnboardingAction } from "./actions";

const selectClass =
  "h-9 w-full rounded-md border bg-background px-3 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-danger";

export function OnboardingForm({
  departments,
  defaults,
}: {
  departments: { id: string; label: string }[];
  defaults: { fullName: string; handle: string };
}) {
  const { execute, result, isPending } = useAction(completeOnboardingAction);
  const fe = (k: string) => fieldError(result, k);
  const thisYear = new Date().getFullYear();

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const s = (k: string) => String(fd.get(k) ?? "");
        execute({
          fullName: s("fullName"),
          handle: s("handle"),
          departmentId: s("departmentId"),
          graduationYear: s("graduationYear"),
          rollNumber: s("rollNumber"),
          skills: s("skills")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
          githubUrl: s("githubUrl"),
          linkedinUrl: s("linkedinUrl"),
          bio: s("bio") || undefined,
          consent: fd.get("consent") === "on" ? true : (false as unknown as true),
        });
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="fullName" label="Full name" error={fe("fullName")}>
          <Input name="fullName" defaultValue={defaults.fullName} autoComplete="name" required />
        </FormField>
        <FormField
          id="handle"
          label="Handle"
          description="buildxsvce.me/u/your-handle"
          error={fe("handle")}
        >
          <Input name="handle" defaultValue={defaults.handle} required />
        </FormField>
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
        <FormField id="graduationYear" label="Graduation year" error={fe("graduationYear")}>
          <Input
            name="graduationYear"
            type="number"
            min={thisYear - 1}
            max={thisYear + 6}
            defaultValue={thisYear + 2}
            required
          />
        </FormField>
        <FormField
          id="rollNumber"
          label="Roll / register number"
          description="Only visible to staff."
          error={fe("rollNumber")}
        >
          <Input name="rollNumber" required />
        </FormField>
        <FormField
          id="skills"
          label="Skills"
          description="Comma separated, e.g. React, Flutter, ML"
          error={fe("skills")}
        >
          <Input name="skills" />
        </FormField>
        <FormField id="githubUrl" label="GitHub URL" error={fe("githubUrl")}>
          <Input name="githubUrl" type="url" placeholder="https://github.com/…" />
        </FormField>
        <FormField id="linkedinUrl" label="LinkedIn URL" error={fe("linkedinUrl")}>
          <Input name="linkedinUrl" type="url" placeholder="https://linkedin.com/in/…" />
        </FormField>
      </div>
      <FormField id="bio" label="Short bio" error={fe("bio")}>
        <Textarea name="bio" rows={3} maxLength={500} />
      </FormField>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="consent" className="mt-1 size-4" required />
        <span>
          I agree to the{" "}
          <a
            className="underline"
            href={`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/legal/privacy`}
            target="_blank"
            rel="noreferrer"
          >
            privacy policy
          </a>{" "}
          and{" "}
          <a
            className="underline"
            href={`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/legal/code-of-conduct`}
            target="_blank"
            rel="noreferrer"
          >
            code of conduct
          </a>
          .
        </span>
      </label>
      {result.serverError || fe("consent") ? (
        <p role="alert" className="text-danger text-sm font-medium">
          {fe("consent") ?? firstError(result)}
        </p>
      ) : null}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : "Finish setup"}
      </Button>
    </form>
  );
}
