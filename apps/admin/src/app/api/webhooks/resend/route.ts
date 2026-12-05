import { createAdminClient } from "@buildx/db/admin";
import type { Json } from "@buildx/db/types";
import { ResendProvider } from "@buildx/email/providers/resend";
import { NextResponse } from "next/server";

/**
 * Resend delivery webhooks (sent/delivered/bounced/complained/opened/clicked), Svix-signed.
 * Stored idempotently by svix-id; the on_email_event trigger updates email_messages and suppressions.
 */
export async function POST(req: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!apiKey || !secret) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  if (!(await new ResendProvider(apiKey, secret).verifyWebhook(req))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = (await req.json()) as {
    type: string;
    created_at?: string;
    data?: { email_id?: string };
  };
  const webhookId = req.headers.get("svix-id")!;
  const db = createAdminClient();
  const providerMessageId = event.data?.email_id ?? null;
  const { data: msg } = providerMessageId
    ? await db
        .from("email_messages")
        .select("id")
        .eq("provider_message_id", providerMessageId)
        .maybeSingle()
    : { data: null };

  const { error } = await db.from("email_events").insert({
    webhook_id: webhookId,
    message_id: msg?.id ?? null,
    provider_message_id: providerMessageId,
    type: event.type,
    payload: event as unknown as Json,
    occurred_at: event.created_at ?? new Date().toISOString(),
  });
  if (error && error.code !== "23505") {
    console.error("[resend-webhook] insert failed", error);
    return NextResponse.json({ error: "Storage failed" }, { status: 500 }); // Svix retries
  }
  return NextResponse.json({ ok: true });
}
