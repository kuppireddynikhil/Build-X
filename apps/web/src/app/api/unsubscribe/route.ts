import { createAdminClient } from "@buildx/db/admin";
import { verifyUnsubscribeToken } from "@buildx/email";
import { rateLimit } from "@buildx/utils";
import { type NextRequest, NextResponse } from "next/server";

/**
 * One-click unsubscribe (RFC 8058). Gmail/Outlook POST here from the List-Unsubscribe header;
 * humans arrive via GET from the footer link.
 */
async function unsubscribe(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("e")?.toLowerCase() ?? "";
  const token = req.nextUrl.searchParams.get("t") ?? "";
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`unsub:${ip}`, 20, 60_000).ok) return { ok: false, status: 429 };
  const secret = process.env.UNSUBSCRIBE_SECRET;
  if (!secret || !email || !(await verifyUnsubscribeToken(secret, email, token)))
    return { ok: false, status: 400 };
  await createAdminClient()
    .from("email_suppressions")
    .upsert(
      { email, reason: "unsubscribe", source: "list-unsubscribe" },
      { onConflict: "email", ignoreDuplicates: true },
    );
  return { ok: true, status: 200 };
}

export async function POST(req: NextRequest) {
  const r = await unsubscribe(req);
  return new NextResponse(null, { status: r.status });
}

export async function GET(req: NextRequest) {
  const r = await unsubscribe(req);
  const body = r.ok
    ? "You've been unsubscribed from BuildX marketing emails. Transactional emails (like review results) will still arrive."
    : "This unsubscribe link is invalid or expired.";
  return new NextResponse(
    `<!doctype html><meta charset="utf-8"><title>BuildX</title><body style="font-family:sans-serif;max-width:560px;margin:80px auto;padding:0 16px"><h1>BuildX</h1><p>${body}</p></body>`,
    {
      status: r.status,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    },
  );
}
