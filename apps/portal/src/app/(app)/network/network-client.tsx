"use client";

import { EmptyState } from "@buildx/ui/blocks/states";
import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import { ConfirmDialog } from "@buildx/ui/blocks/confirm-dialog";
import { Avatar, AvatarFallback, initials } from "@buildx/ui/components/misc";
import { Input } from "@buildx/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@buildx/ui/components/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@buildx/ui/components/tabs";
import { toast } from "@buildx/ui/components/sonner";
import {
  ArrowUpRight,
  Check,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import {
  INITIAL_FOLLOWER_IDS,
  INITIAL_FOLLOWING_IDS,
  INITIAL_REQUESTS,
  MOCK_STUDENTS,
  type Student,
} from "./mock-data";

export function NetworkClient() {
  const [followerIds, setFollowerIds] = React.useState(INITIAL_FOLLOWER_IDS);
  const [followingIds, setFollowingIds] = React.useState(INITIAL_FOLLOWING_IDS);
  const [requests, setRequests] = React.useState(INITIAL_REQUESTS);
  const [search, setSearch] = React.useState("");
  const [department, setDepartment] = React.useState("all");
  const [skill, setSkill] = React.useState("all");

  const studentsById = React.useMemo(
    () => new Map(MOCK_STUDENTS.map((student) => [student.id, student])),
    [],
  );
  const followers = followerIds.flatMap((id) => {
    const student = studentsById.get(id);
    return student ? [student] : [];
  });
  const following = followingIds.flatMap((id) => {
    const student = studentsById.get(id);
    return student ? [student] : [];
  });
  const filteredStudents = MOCK_STUDENTS.filter((student) => {
    const matchesSearch = student.name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesDepartment = department === "all" || student.department === department;
    const matchesSkill =
      skill === "all" || student.skills.some((studentSkill) => studentSkill === skill);
    return matchesSearch && matchesDepartment && matchesSkill;
  });
  const departments = [...new Set(MOCK_STUDENTS.map((student) => student.department))].sort();
  const skills = [...new Set(MOCK_STUDENTS.flatMap((student) => student.skills))].sort();

  function followStudent(student: Student) {
    setFollowingIds((current) =>
      current.includes(student.id) ? current : [...current, student.id],
    );
    toast.success(`You're now following ${student.name}.`);
  }

  function unfollowStudent(student: Student) {
    setFollowingIds((current) => current.filter((id) => id !== student.id));
    toast.success(`You unfollowed ${student.name}.`);
  }

  function acceptRequest(student: Student) {
    setFollowerIds((current) =>
      current.includes(student.id) ? current : [...current, student.id],
    );
    setRequests((current) => current.filter((request) => request.studentId !== student.id));
    toast.success(`${student.name} is now following you.`);
  }

  function rejectRequest(student: Student) {
    setRequests((current) => current.filter((request) => request.studentId !== student.id));
    toast.success(`Request from ${student.name} declined.`);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <NetworkStat icon={UsersRound} label="Followers" count={followerIds.length} />
        <NetworkStat icon={UserCheck} label="Following" count={followingIds.length} />
        <NetworkStat icon={UserPlus} label="Pending requests" count={requests.length} />
      </div>

      <Tabs defaultValue="discover">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">
          <TabsTrigger value="discover" className="py-2">
            Discover
          </TabsTrigger>
          <TabsTrigger value="followers" className="py-2">
            Followers <Count>{followerIds.length}</Count>
          </TabsTrigger>
          <TabsTrigger value="following" className="py-2">
            Following <Count>{followingIds.length}</Count>
          </TabsTrigger>
          <TabsTrigger value="requests" className="py-2">
            Requests <Count>{requests.length}</Count>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="discover" className="mt-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Discover students</h2>
            <p className="text-muted-foreground text-sm">
              Find makers with shared interests and skills.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(12rem,0.65fr)_minmax(12rem,0.65fr)]">
            <div className="relative">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search students"
                aria-label="Search by student name"
                className="pl-9"
              />
            </div>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger aria-label="Filter by department">
                <SelectValue placeholder="All departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All departments</SelectItem>
                {departments.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={skill} onValueChange={setSkill}>
              <SelectTrigger aria-label="Filter by skill">
                <SelectValue placeholder="All skills" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All skills</SelectItem>
                {skills.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {filteredStudents.length ? (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredStudents.map((student) => (
                <li key={student.id}>
                  <StudentCard
                    student={student}
                    mode="discover"
                    isFollowing={followingIds.includes(student.id)}
                    onFollow={() => followStudent(student)}
                    onUnfollow={() => unfollowStudent(student)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Search}
              title="No students found"
              description="Try a different name, department or skill."
              className="bg-card"
            />
          )}
        </TabsContent>

        <TabsContent value="followers" className="mt-5">
          <StudentList
            students={followers}
            emptyTitle="No followers yet"
            emptyDescription="When students follow you, they will appear here."
            renderStudent={(student) => (
              <StudentCard
                student={student}
                mode="follower"
                isFollowing={followingIds.includes(student.id)}
                onFollow={() => followStudent(student)}
                onUnfollow={() => unfollowStudent(student)}
              />
            )}
          />
        </TabsContent>

        <TabsContent value="following" className="mt-5">
          <StudentList
            students={following}
            emptyTitle="You aren't following anyone yet"
            emptyDescription="Discover makers and follow students whose work interests you."
            renderStudent={(student) => (
              <StudentCard
                student={student}
                mode="following"
                isFollowing
                onFollow={() => followStudent(student)}
                onUnfollow={() => unfollowStudent(student)}
              />
            )}
          />
        </TabsContent>

        <TabsContent value="requests" className="mt-5">
          {requests.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {requests.map((request) => {
                const student = studentsById.get(request.studentId);
                if (!student) return null;
                return (
                  <li key={request.studentId}>
                    <RequestCard
                      student={student}
                      requestedAt={request.requestedAt}
                      onAccept={() => acceptRequest(student)}
                      onReject={() => rejectRequest(student)}
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={Users}
              title="No pending requests"
              description="Connection requests from other makers will show up here."
              className="bg-card"
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function NetworkStat({
  icon: Icon,
  label,
  count,
}: {
  icon: typeof UsersRound;
  label: string;
  count: number;
}) {
  return (
    <div className="bg-card shadow-card flex items-center gap-3 rounded-xl border p-4">
      <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <p className="text-2xl leading-none font-semibold">{count}</p>
        <p className="text-muted-foreground mt-1 text-sm">{label}</p>
      </div>
    </div>
  );
}

function Count({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-muted text-muted-foreground inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs">
      {children}
    </span>
  );
}

function StudentList({
  students,
  emptyTitle,
  emptyDescription,
  renderStudent,
}: {
  students: Student[];
  emptyTitle: string;
  emptyDescription: string;
  renderStudent: (student: Student) => React.ReactNode;
}) {
  if (!students.length) {
    return (
      <EmptyState
        icon={UsersRound}
        title={emptyTitle}
        description={emptyDescription}
        className="bg-card"
      />
    );
  }

  return (
    <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {students.map((student) => (
        <li key={student.id}>{renderStudent(student)}</li>
      ))}
    </ul>
  );
}

function StudentCard({
  student,
  mode,
  isFollowing,
  onFollow,
  onUnfollow,
}: {
  student: Student;
  mode: "discover" | "follower" | "following";
  isFollowing: boolean;
  onFollow: () => void;
  onUnfollow: () => void;
}) {
  return (
    <article className="bg-card shadow-card hover:border-primary/40 flex h-full flex-col rounded-xl border p-4 transition-colors">
      <Link
        href={`/network/${student.handle}`}
        aria-label={`View ${student.name}'s profile`}
        className="group focus-visible:ring-ring/50 block flex-1 rounded-md outline-none focus-visible:ring-[3px]"
      >
        <div className="flex items-start gap-3">
          <Avatar className="size-12 border">
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
              {initials(student.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <span className="group-hover:text-primary inline-flex max-w-full items-center gap-1 font-semibold group-hover:underline">
              <span className="truncate">{student.name}</span>
              <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
            </span>
            <p className="text-muted-foreground mt-0.5 text-xs">{student.department}</p>
            <p className="text-muted-foreground mt-1 text-xs">{student.year}</p>
          </div>
        </div>
        <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
          {student.skills.map((studentSkill) => (
            <Badge key={studentSkill} variant="secondary">
              {studentSkill}
            </Badge>
          ))}
        </div>
        {mode === "discover" ? (
          <div className="text-muted-foreground mt-4 flex items-center gap-4 text-xs">
            <span>{student.followers + Number(isFollowing)} followers</span>
            <span>{student.projects} projects</span>
          </div>
        ) : null}
      </Link>

      <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
        <Button asChild size="sm" variant="outline">
          <Link href={`/network/${student.handle}`}>View profile</Link>
        </Button>
        {isFollowing ? (
          <UnfollowButton student={student} onUnfollow={onUnfollow} />
        ) : (
          <Button size="sm" onClick={onFollow}>
            <UserPlus aria-hidden />
            {mode === "follower" ? "Follow back" : "Follow"}
          </Button>
        )}
      </div>
    </article>
  );
}

function UnfollowButton({ student, onUnfollow }: { student: Student; onUnfollow: () => void }) {
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="secondary">
          <UserCheck aria-hidden />
          Following
        </Button>
      }
      title={`Unfollow ${student.name}?`}
      description={`You won't see ${student.name}'s updates in your following list.`}
      confirmLabel="Unfollow"
      onConfirm={onUnfollow}
    />
  );
}

function RequestCard({
  student,
  requestedAt,
  onAccept,
  onReject,
}: {
  student: Student;
  requestedAt: string;
  onAccept: () => void;
  onReject: () => void;
}) {
  return (
    <article className="bg-card shadow-card flex h-full flex-col rounded-xl border p-4">
      <Link
        href={`/network/${student.handle}`}
        aria-label={`View ${student.name}'s profile`}
        className="focus-visible:ring-ring/50 block flex-1 rounded-md outline-none focus-visible:ring-[3px]"
      >
        <div className="flex items-start gap-3">
          <Avatar className="size-12 border">
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
              {initials(student.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <span className="hover:text-primary font-semibold hover:underline">{student.name}</span>
            <p className="text-muted-foreground mt-0.5 text-xs">{student.department}</p>
            <p className="text-muted-foreground mt-1 text-xs">{student.year}</p>
          </div>
          <span className="text-muted-foreground shrink-0 text-xs">{requestedAt}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {student.skills.map((studentSkill) => (
            <Badge key={studentSkill} variant="secondary">
              {studentSkill}
            </Badge>
          ))}
        </div>
      </Link>
      <div className="mt-4 flex gap-2 border-t pt-3">
        <Button size="sm" onClick={onAccept}>
          <Check aria-hidden /> Accept
        </Button>
        <Button size="sm" variant="outline" onClick={onReject}>
          <X aria-hidden /> Reject
        </Button>
      </div>
    </article>
  );
}
