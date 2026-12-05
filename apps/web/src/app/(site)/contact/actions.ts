"use server";

import { createAdminClient } from "@buildx/db/admin";
import { rateLimit } from "@buildx/utils";
import { headers } from "next/headers";
import { z } from "zod";
import { verifyTurnstile } from "@/lib/turnstile";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().transform((v) => v.toLowerCase()),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(5000),
  turnstileToken: z.string().optional(),
});

export type ContactState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
} | null;

/** Public contact form → support ticket (source "web"). Turnstile + rate limited. */
export async function submitContactAction(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`contact:${ip}`, 5, 10 * 60_000).ok) {
    return { ok: false, message: "Too many messages. Please try again in a few minutes." };
  }

  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    message: formData.get("message"),
    turnstileToken: formData.get("cf-turnstile-response") ?? undefined,
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  if (!(await verifyTurnstile(parsed.data.turnstileToken, ip))) {
    return { ok: false, message: "Bot check failed. Please refresh and try again." };
  }

  const db = createAdminClient();
  const { data: ticket, error } = await db
    .from("support_tickets")
    .insert({ subject: parsed.data.subject, requester_email: parsed.data.email, source: "web" })
    .select("id, number")
    .single();
  if (error || !ticket)
    return {
      ok: false,
      message: "We couldn't send your message. Please email team@buildxsvce.me.",
    };

  await db.from("ticket_messages").insert({
    ticket_id: ticket.id,
    body: `From: ${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.message}`,
  });
  return {
    ok: true,
    message: `Thanks! Your message is ticket #${ticket.number}. We'll reply by email.`,
  };
}
