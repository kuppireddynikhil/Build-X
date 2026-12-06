import { PageHeader } from "@buildx/ui/blocks/page-header";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import { EmptyState } from "@buildx/ui/blocks/states";
import { Avatar, AvatarFallback } from "@buildx/ui/components/misc";
import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import { ArrowLeft, Building2, FolderKanban, GraduationCap, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { INITIAL_FOLLOWING_IDS, MOCK_STUDENTS, MOCK_STUDENT_PROFILES } from "../mock-data";
import { ProfileActions } from "./profile-actions";

type RouteParams = Promise<{ handle: string }>;

export async function generateMetadata({ params }: { params: RouteParams }): Promise<Metadata> {
  const { handle } = await params;
  const student = MOCK_STUDENTS.find((candidate) => candidate.handle === handle);
  return { title: student?.name ?? "Student profile" };
}

export default async function StudentPublicProfilePage({ params }: { params: RouteParams }) {
  const { handle } = await params;
  const student = MOCK_STUDENTS.find((candidate) => candidate.handle === handle);
  if (!student) notFound();

  const profile = MOCK_STUDENT_PROFILES[student.id];
  if (!profile) notFound();

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Student profile"
        description="A public profile from the BuildX student community."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/network">
              <ArrowLeft aria-hidden /> Back to Network
            </Link>
          </Button>
        }
      />

      <section className="bg-card shadow-card rounded-xl border p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar className="size-20 border">
            <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
              {getInitials(student.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-2">
            <h2 className="text-xl font-semibold">{student.name}</h2>
            <p className="text-muted-foreground text-sm">@{student.handle}</p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{student.department}</Badge>
              <Badge variant="muted">{student.year}</Badge>
            </div>
          </div>
        </div>
        <p className="text-muted-foreground mt-5 max-w-2xl border-t pt-4 text-sm leading-6">
          {profile.introduction}
        </p>
      </section>

      <ProfileActions
        initialFollowers={student.followers}
        following={student.following}
        initialFollowing={INITIAL_FOLLOWING_IDS.includes(student.id)}
        initialConnectionStatus={profile.connectionStatus}
      />

      <dl
        className="bg-card mt-5 grid gap-4 rounded-xl border p-4 sm:grid-cols-3"
        aria-label="Student information"
      >
        <ProfileDetail icon={Building2} label="College" value={profile.college} />
        <ProfileDetail icon={MapPin} label="Location" value={profile.location} />
        <ProfileDetail icon={GraduationCap} label="Academic year" value={student.year} />
      </dl>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <ProfileTags title="Technical skills" items={student.skills} />
        <ProfileTags title="Interests" items={profile.interests} />
      </div>

      <section className="mt-10 space-y-4" aria-labelledby="student-projects">
        <div>
          <h2 id="student-projects" className="text-title font-semibold">
            Published projects
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Work shared publicly by {student.name.split(" ")[0]}.
          </p>
        </div>
        {profile.publishedProjects.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {profile.publishedProjects.map((project) => (
              <li key={project.id}>
                <Link
                  href={`/projects/${project.id}`}
                  className="bg-card shadow-card group hover:border-primary/40 focus-visible:ring-ring/50 block h-full rounded-xl border p-4 transition-colors focus-visible:ring-[3px]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="group-hover:text-primary font-semibold">{project.title}</h3>
                    <StatusBadge status={project.status} />
                  </div>
                  <p className="text-muted-foreground mt-2 text-sm">{project.tagline}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={FolderKanban}
            title="No published projects yet"
            description="Published student projects will appear here."
            className="bg-card"
          />
        )}
      </section>
    </div>
  );
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function ProfileDetail({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Building2;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">
        <dt className="text-muted-foreground text-xs">{label}</dt>
        <dd className="mt-1 text-sm font-medium">{value}</dd>
      </div>
    </div>
  );
}

function ProfileTags({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="space-y-3" aria-label={title}>
      <h2 className="text-title font-semibold">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item}>
            <Badge variant="secondary">{item}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}
