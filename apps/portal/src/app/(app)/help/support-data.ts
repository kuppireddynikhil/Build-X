export const SUPPORT_CATEGORIES = [
  "Project Submission",
  "Profile Issues",
  "Team Management",
  "Networking",
  "Notifications",
  "Technical Issue",
  "Other",
] as const;

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export const SUPPORT_STATUSES = ["Submitted", "In Progress", "Resolved", "Closed"] as const;

export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export type SupportAttachment = {
  file: File;
  previewUrl: string;
};

export type SupportRequest = {
  id: string;
  title: string;
  category: SupportCategory;
  description: string;
  submittedAt: string;
  status: SupportStatus;
  attachment?: SupportAttachment;
  response?: string;
};

export type NewSupportRequest = {
  title: string;
  category: SupportCategory;
  description: string;
  attachment?: File;
};

export function formatSupportDate(value: string, includeTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeZone: "UTC",
    ...(includeTime ? { timeStyle: "short" } : {}),
  };
  return new Intl.DateTimeFormat("en-US", options).format(date);
}

export const INITIAL_SUPPORT_REQUESTS: SupportRequest[] = [
  {
    id: "BX-001",
    title: "Unable to upload project",
    category: "Project Submission",
    description:
      "The project submission page stays on the upload step after I select my project image.",
    submittedAt: "2026-12-03T10:30:00.000Z",
    status: "In Progress",
    response:
      "Our team is checking the upload flow. Please keep the page open until the upload finishes.",
  },
  {
    id: "BX-002",
    title: "Profile picture not updating",
    category: "Profile Issues",
    description:
      "I uploaded a new profile picture, but my old picture is still shown on my profile.",
    submittedAt: "2026-12-02T14:15:00.000Z",
    status: "Resolved",
    response:
      "The profile image cache was refreshed. Your updated picture should now appear across BuildXB.",
  },
  {
    id: "BX-003",
    title: "Notification not appearing",
    category: "Notifications",
    description: "I received a project update, but it does not appear in my notifications list.",
    submittedAt: "2026-12-04T08:45:00.000Z",
    status: "Submitted",
  },
];
