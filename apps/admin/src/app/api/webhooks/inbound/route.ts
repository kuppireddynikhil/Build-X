import { createAdminClient } from "@buildx/db/admin";
import { CloudflareInboundAdapter } from "@buildx/email/providers/cloudflare";
import { NextResponse } from "next/server";
import { ingestInboundEmail } from "@/lib/inbox";

/**
 * Inbound email from services/email-inbound-worker (Cloudflare Email Routing → Worker → here).
 * Auth: HMAC-SHA256 over the raw body in `x-buildx-signature: t=<unix>,v1=<hex>` (5-minute window).
 * Returns 2xx only after the message is stored, so the worker retries on failure.
 */
export async function POST(req: Request) {
  const secret = process.env.INBOUND_EMAIL_SECRET;
  if (!secret) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const adapter = new CloudflareInboundAdapter(secret);
  if (!(await adapter.verifyWebhook(req)))
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  let email;
  try {
    email = await adapter.parseInbound(req);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 422 });
  }

  const db = createAdminClient();
  const result = await ingestInboundEmail(db, email);
  if (!result.duplicate && !result.isSpam) {
    // Fan out to staff who can read the inbox (in-app only; digest covers email).
    const { data: staff } = await db
      .from("user_roles")
      .select("user_id")
      .in("role", ["super_admin", "admin"]);
    for (const userId of new Set((staff ?? []).map((s) => s.user_id))) {
      await db.rpc("enqueue_notification", {
        p_user_id: userId,
        p_type: "admin.inbound_email",
        p_title: `New email: ${email.subject.slice(0, 80)}`,
        p_body: `From ${email.from.name ?? email.from.address}`,
        p_href: `/inbox/${result.threadId}`,
        p_dedupe_key: `inbound:${email.messageId}:${userId}`,
      });
    }
  }
  return NextResponse.json({ ok: true, threadId: result.threadId, duplicate: result.duplicate });
}
