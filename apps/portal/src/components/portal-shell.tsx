"use client";

import { AppShell } from "@buildx/ui/blocks/app-shell";
import { CommandMenu } from "@buildx/ui/blocks/command-menu";
import { ThemeToggle } from "@buildx/ui/blocks/theme";
import { Avatar, AvatarFallback, AvatarImage, initials } from "@buildx/ui/components/misc";
import { Button } from "@buildx/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@buildx/ui/components/dropdown-menu";
import { LiveNotificationBell } from "@buildx/notifications/client";
import { FilePlus2, LogOut } from "lucide-react";
import Link from "next/link";
import { portalNav } from "@/lib/nav";

export type ShellUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  handle: string | null;
};

export function PortalShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const groups = [
    {
      heading: "Actions",
      items: [
        {
          id: "new-project",
          label: "Submit a new project",
          icon: FilePlus2,
          href: "/projects/new",
          shortcut: "c p",
        },
      ],
    },
    ...portalNav.map((g) => ({
      heading: g.label,
      items: g.items.map((i) => ({
        id: i.href,
        label: i.title,
        icon: i.icon,
        href: i.href,
        shortcut: i.shortcut,
      })),
    })),
  ];

  return (
    <AppShell
      brand={
        <Link href="/" className="text-lg font-bold tracking-tight">
          Build<span className="text-accent-brand">X</span>
        </Link>
      }
      nav={portalNav}
      topbar={
        <div className="flex flex-1 items-center justify-end gap-2">
          <CommandMenu groups={groups} />
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/projects/new">
              <FilePlus2 className="size-4" aria-hidden /> New project
            </Link>
          </Button>
          <LiveNotificationBell userId={user.id} viewAllHref="/notifications" />
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Account menu"
                className="rounded-full"
              >
                <Avatar className="size-8">
                  {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
                  <AvatarFallback>{initials(user.name)}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">
                {user.name}
                <span className="text-muted-foreground block truncate text-xs font-normal">
                  {user.email}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {user.handle ? (
                <DropdownMenuItem asChild>
                  <a href={`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/u/${user.handle}`}>
                    Public profile
                  </a>
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem asChild>
                <Link href="/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <form action="/auth/signout" method="post">
                <DropdownMenuItem asChild>
                  <button type="submit" className="w-full">
                    <LogOut className="size-4" aria-hidden /> Sign out
                  </button>
                </DropdownMenuItem>
              </form>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
