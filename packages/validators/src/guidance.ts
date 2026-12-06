import { z } from "zod";
import { uuid } from "./common";
import { TICKET_STATUSES } from "./enums";

export const GUIDANCE_CATEGORIES = [
  "Project Guidance",
  "Technical Assistance",
  "Career Guidance",
  "Team Collaboration",
  "Research and Innovation",
  "Platform Support",
  "Other",
] as const;

export type GuidanceCategory = (typeof GUIDANCE_CATEGORIES)[number];

export const createGuidanceRequestSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Enter a brief subject (at least 3 characters)")
    .max(160, "Subject must be 160 characters or fewer"),
  category: z.enum(GUIDANCE_CATEGORIES, { error: "Select a category" }),
  description: z
    .string()
    .trim()
    .min(10, "Describe the guidance you need (at least 10 characters)")
    .max(4000, "Description must be 4000 characters or fewer"),
});
export type CreateGuidanceRequestInput = z.input<typeof createGuidanceRequestSchema>;

export const replyGuidanceRequestSchema = z.object({
  ticketId: uuid,
  body: z
    .string()
    .trim()
    .min(1, "Write a message before sending")
    .max(4000, "Message must be 4000 characters or fewer"),
});

export const adminTicketReplySchema = z.object({
  ticketId: uuid,
  body: z
    .string()
    .trim()
    .min(1, "Write a message before sending")
    .max(4000, "Message must be 4000 characters or fewer"),
  isInternal: z.boolean().default(false),
  status: z.enum(TICKET_STATUSES).optional(),
});

export const adminTicketStatusSchema = z.object({
  ticketId: uuid,
  status: z.enum(TICKET_STATUSES),
});
