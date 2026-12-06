"use client";

import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@buildx/ui/components/command";
import { FormField } from "@buildx/ui/components/form-field";
import { Input, Textarea } from "@buildx/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@buildx/ui/components/overlay";
import { toast } from "@buildx/ui/components/sonner";
import { changePasswordSchema, updateProfileSchema } from "@buildx/validators";
import {
  Briefcase,
  Check,
  ChevronsUpDown,
  Eye,
  EyeOff,
  GitBranch,
  Globe,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import * as React from "react";
import { firstError } from "@/lib/action-errors";
import { updatePasswordAction, updateProfileAction } from "./actions";

export type SkillOption = {
  id: string;
  name: string;
  slug: string;
};

export type ProfileFormValues = {
  fullName: string;
  rollNumber: string;
  handle: string;
  bio: string;
  skillIds: string[];
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
};

type SecurityConfig = {
  authProviders: string[];
  signedInWithPassword: boolean;
  passwordManagementEnabled: boolean;
};

type FieldErrors = Partial<Record<keyof ProfileFormValues, string>>;
type PasswordFieldErrors = Partial<
  Record<"currentPassword" | "newPassword" | "confirmPassword", string>
>;

const PROVIDER_LABELS: Record<string, string> = {
  google: "Google Workspace",
  email: "College Email OTP",
  password: "Password",
};

export function EditProfileForm({
  email,
  initialValues,
  skills,
  security,
}: {
  email: string;
  initialValues: ProfileFormValues;
  skills: SkillOption[];
  security: SecurityConfig;
}) {
  const [saved, setSaved] = React.useState<ProfileFormValues>(initialValues);
  const [values, setValues] = React.useState<ProfileFormValues>(initialValues);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [skillsOpen, setSkillsOpen] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showNew, setShowNew] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [pwErrors, setPwErrors] = React.useState<PasswordFieldErrors>({});

  const skillMap = React.useMemo(() => new Map(skills.map((s) => [s.id, s])), [skills]);
  const selectedSkills = React.useMemo(
    () => values.skillIds.map((id) => skillMap.get(id)).filter((s): s is SkillOption => Boolean(s)),
    [values.skillIds, skillMap],
  );

  const isDirty = React.useMemo(
    () => JSON.stringify(values) !== JSON.stringify(saved),
    [values, saved],
  );

  const profileAction = useAction(updateProfileAction, {
    onSuccess: ({ data }) => {
      if (data) {
        setSaved(data);
        setValues(data);
      }
      setErrors({});
      toast.success("Profile updated");
    },
    onError: ({ error }) => {
      const message = firstError(error) ?? "Couldn't save your profile. Please try again.";
      toast.error(message);
    },
  });

  const passwordAction = useAction(updatePasswordAction, {
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwErrors({});
      toast.success("Password updated");
    },
    onError: ({ error }) => {
      toast.error(firstError(error) ?? "Couldn't update your password.");
    },
  });

  function updateField<K extends keyof ProfileFormValues>(key: K, next: ProfileFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: next }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function toggleSkill(skillId: string) {
    setValues((prev) => {
      const exists = prev.skillIds.includes(skillId);
      const nextIds = exists
        ? prev.skillIds.filter((id) => id !== skillId)
        : [...prev.skillIds, skillId];
      return { ...prev, skillIds: nextIds };
    });
    if (errors.skillIds) setErrors((prev) => ({ ...prev, skillIds: undefined }));
  }

  function handleProfileSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (profileAction.isPending) return;

    const parsed = updateProfileSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ProfileFormValues | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      toast.error("Please fix the highlighted fields before saving.");
      return;
    }

    setErrors({});
    profileAction.execute(values);
  }

  function handleCancel() {
    setValues(saved);
    setErrors({});
    profileAction.reset();
  }

  function handlePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (passwordAction.isPending) return;

    const nextPwErrors: PasswordFieldErrors = {};
    if (security.signedInWithPassword && !currentPassword) {
      nextPwErrors.currentPassword = "Enter your current password";
    }
    const parsed = changePasswordSchema.safeParse({
      currentPassword: currentPassword || undefined,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof PasswordFieldErrors | undefined;
        if (key && !nextPwErrors[key]) nextPwErrors[key] = issue.message;
      }
    }
    if (Object.keys(nextPwErrors).length > 0) {
      setPwErrors(nextPwErrors);
      return;
    }

    setPwErrors({});
    passwordAction.execute({
      currentPassword: currentPassword || undefined,
      newPassword,
      confirmPassword,
    });
  }

  const serverErrorMessage =
    profileAction.result.serverError ??
    (profileAction.result.validationErrors ? firstError(profileAction.result) : undefined);

  return (
    <div className="grid gap-6">
      <form onSubmit={handleProfileSubmit} noValidate className="grid gap-6">
        {/* Section A — Personal information */}
        <Card>
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
            <CardDescription>
              Your core student identity across BuildX projects, teams and maker profiles.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField id="fullName" label="Full Name" error={errors.fullName}>
                <Input
                  name="fullName"
                  autoComplete="name"
                  value={values.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </FormField>

              <FormField
                id="rollNumber"
                label="Roll Number"
                description="Institutional register number (visible to staff only)."
                error={errors.rollNumber}
              >
                <Input
                  name="rollNumber"
                  value={values.rollNumber}
                  onChange={(e) => updateField("rollNumber", e.target.value)}
                  placeholder="e.g. 2023CSE001"
                  required
                />
              </FormField>

              <FormField
                id="handle"
                label="Username"
                description="Public maker URL: buildxsvce.me/u/your-username"
                error={errors.handle}
              >
                <Input
                  name="handle"
                  autoComplete="username"
                  value={values.handle}
                  onChange={(e) => updateField("handle", e.target.value)}
                  placeholder="e.g. kavya-02"
                  required
                />
              </FormField>

              <FormField
                id="collegeEmail"
                label={
                  <span className="inline-flex items-center gap-1.5">
                    College Email
                    <Lock className="text-muted-foreground size-3.5" aria-hidden />
                  </span>
                }
                description="Your registered college email cannot be changed."
              >
                <Input
                  type="email"
                  value={email}
                  readOnly
                  aria-readonly="true"
                  className="bg-muted/60 text-muted-foreground cursor-not-allowed"
                />
              </FormField>
            </div>

            <FormField
              id="bio"
              label="Bio"
              description={`${values.bio.length}/500 characters`}
              error={errors.bio}
            >
              <Textarea
                name="bio"
                rows={4}
                maxLength={500}
                value={values.bio}
                onChange={(e) => updateField("bio", e.target.value)}
                placeholder="Tell peers and mentors what you're building or interested in…"
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Section B — Technical skills */}
        <Card>
          <CardHeader>
            <CardTitle>Technical skills</CardTitle>
            <CardDescription>
              Select skills from the BuildX catalog to highlight your strengths.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <FormField
              id="skills-picker"
              label="Skills"
              description="Search and pick up to 25 predefined skills."
              error={errors.skillIds}
            >
              <Popover open={skillsOpen} onOpenChange={setSkillsOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={skillsOpen}
                    className="w-full justify-between font-normal"
                  >
                    <span className="text-muted-foreground truncate">
                      {selectedSkills.length > 0
                        ? `${selectedSkills.length} skill${selectedSkills.length === 1 ? "" : "s"} selected`
                        : "Search and select technical skills…"}
                    </span>
                    <ChevronsUpDown className="size-4 opacity-50" aria-hidden />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                >
                  <Command>
                    <CommandInput placeholder="Search skills…" />
                    <CommandList>
                      <CommandEmpty>No matching skills found.</CommandEmpty>
                      <CommandGroup>
                        {skills.map((skill) => {
                          const selected = values.skillIds.includes(skill.id);
                          return (
                            <CommandItem
                              key={skill.id}
                              value={skill.name}
                              onSelect={() => toggleSkill(skill.id)}
                            >
                              <Check
                                className={`size-4 ${selected ? "opacity-100" : "opacity-0"}`}
                                aria-hidden
                              />
                              <span>{skill.name}</span>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </FormField>

            {selectedSkills.length > 0 ? (
              <div className="flex flex-wrap gap-2" aria-label="Selected skills">
                {selectedSkills.map((skill) => (
                  <Badge key={skill.id} variant="secondary" className="gap-1.5 py-1 pr-1.5 pl-2.5">
                    <span>{skill.name}</span>
                    <button
                      type="button"
                      onClick={() => toggleSkill(skill.id)}
                      aria-label={`Remove ${skill.name}`}
                      className="hover:bg-muted-foreground/20 rounded-full p-0.5 transition-colors"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                No skills selected yet. Use the dropdown above to add your technical skills.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Section C — Professional links */}
        <Card>
          <CardHeader>
            <CardTitle>Professional links</CardTitle>
            <CardDescription>
              Optional links shown on your maker profile and project pages.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <FormField
              id="githubUrl"
              label={
                <span className="inline-flex items-center gap-1.5">
                  <GitBranch className="size-4" aria-hidden />
                  GitHub profile URL
                </span>
              }
              error={errors.githubUrl}
            >
              <Input
                name="githubUrl"
                type="url"
                value={values.githubUrl}
                onChange={(e) => updateField("githubUrl", e.target.value)}
                placeholder="https://github.com/username"
              />
            </FormField>

            <FormField
              id="linkedinUrl"
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="size-4" aria-hidden />
                  LinkedIn profile URL
                </span>
              }
              error={errors.linkedinUrl}
            >
              <Input
                name="linkedinUrl"
                type="url"
                value={values.linkedinUrl}
                onChange={(e) => updateField("linkedinUrl", e.target.value)}
                placeholder="https://www.linkedin.com/in/username"
              />
            </FormField>

            <FormField
              id="portfolioUrl"
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="size-4" aria-hidden />
                  Portfolio website URL
                </span>
              }
              className="sm:col-span-2"
              error={errors.portfolioUrl}
            >
              <Input
                name="portfolioUrl"
                type="url"
                value={values.portfolioUrl}
                onChange={(e) => updateField("portfolioUrl", e.target.value)}
                placeholder="https://your-portfolio.dev"
              />
            </FormField>
          </CardContent>

          <CardFooter className="flex flex-col items-stretch justify-between gap-3 border-t pt-4 sm:flex-row sm:items-center">
            <div className="min-h-5 text-sm">
              {serverErrorMessage ? (
                <p role="alert" className="text-danger font-medium">
                  {serverErrorMessage}
                </p>
              ) : isDirty ? (
                <p className="text-muted-foreground">You have unsaved changes.</p>
              ) : (
                <p className="text-muted-foreground">All changes saved.</p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={!isDirty || profileAction.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={profileAction.isPending || !isDirty}>
                {profileAction.isPending ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </CardFooter>
        </Card>
      </form>

      {/* Section D — Account security */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-5" aria-hidden />
                Account security
              </CardTitle>
              <CardDescription className="mt-1">
                Manage how you authenticate with your BuildX student account.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {security.authProviders.length > 0 ? (
                security.authProviders.map((provider) => (
                  <Badge key={provider} variant="outline">
                    {PROVIDER_LABELS[provider] ?? provider}
                  </Badge>
                ))
              ) : (
                <Badge variant="outline">College Email OTP</Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {security.passwordManagementEnabled ? (
            <form onSubmit={handlePasswordSubmit} noValidate className="grid max-w-md gap-4">
              {security.signedInWithPassword ? (
                <FormField
                  id="currentPassword"
                  label="Current password"
                  error={pwErrors.currentPassword}
                >
                  <div className="relative">
                    <Input
                      id="currentPassword"
                      type={showCurrent ? "text" : "password"}
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        setPwErrors((p) => ({ ...p, currentPassword: undefined }));
                      }}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent((v) => !v)}
                      aria-label={showCurrent ? "Hide current password" : "Show current password"}
                      className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex items-center px-3"
                    >
                      {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </FormField>
              ) : (
                <p className="text-muted-foreground rounded-lg border border-dashed px-3 py-2 text-xs">
                  You signed in without a password. Set a password below for local development login
                  if needed.
                </p>
              )}

              <FormField
                id="newPassword"
                label="New password"
                description="Minimum 10 characters."
                error={pwErrors.newPassword}
              >
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPwErrors((p) => ({ ...p, newPassword: undefined }));
                    }}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={showNew ? "Hide new password" : "Show new password"}
                    className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex items-center px-3"
                  >
                    {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </FormField>

              <FormField
                id="confirmPassword"
                label="Confirm new password"
                error={pwErrors.confirmPassword}
              >
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setPwErrors((p) => ({ ...p, confirmPassword: undefined }));
                    }}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                    className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex items-center px-3"
                  >
                    {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </FormField>

              {passwordAction.result.serverError ? (
                <p role="alert" className="text-danger text-sm font-medium">
                  {passwordAction.result.serverError}
                </p>
              ) : null}

              <div>
                <Button type="submit" variant="secondary" disabled={passwordAction.isPending}>
                  <KeyRound className="size-4" aria-hidden />
                  {passwordAction.isPending ? "Updating…" : "Update Password"}
                </Button>
              </div>
            </form>
          ) : (
            <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
              <p className="text-foreground font-medium">Passwordless sign-in is active</p>
              <p className="mt-1">
                BuildX accounts authenticate via 6-digit college email OTP or Google Workspace (
                <span className="font-mono text-xs">@svce.ac.in</span>). Password-based login is not
                enabled by the BuildX authentication policy in this environment.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
