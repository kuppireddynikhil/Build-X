import type { NavGroup } from "@buildx/ui/blocks/app-shell";
import {
  Award,
  Bell,
  CalendarDays,
  FolderKanban,
  GraduationCap,
  House,
  LifeBuoy,
  Megaphone,
  Settings,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";

/** Single source of truth for portal navigation, the ⌘K palette and `g x` shortcuts. */
export const portalNav: NavGroup[] = [
  {
    label: "Build",
    items: [
      { title: "Home", href: "/", icon: House, shortcut: "g h" },
      { title: "My projects", href: "/projects", icon: FolderKanban, shortcut: "g p" },
      { title: "Teams", href: "/teams", icon: Users, shortcut: "g t" },
      { title: "Collab board", href: "/board", icon: Megaphone, shortcut: "g b" },
    ],
  },
  {
    label: "Grow",
    items: [
      { title: "Network", href: "/network", icon: Sparkles, shortcut: "g n" },
      { title: "Mentors", href: "/mentors", icon: GraduationCap, shortcut: "g m" },
      { title: "Events", href: "/events", icon: CalendarDays, shortcut: "g e" },
      { title: "Certificates", href: "/certificates", icon: Award, shortcut: "g c" },
    ],
  },
  {
    label: "You",
    items: [
      { title: "Portfolio", href: "/portfolio", icon: UserRound },
      { title: "Notifications", href: "/notifications", icon: Bell, shortcut: "g i" },
      { title: "Settings", href: "/settings", icon: Settings, shortcut: "g s" },
      { title: "Help", href: "/help", icon: LifeBuoy },
    ],
  },
];
