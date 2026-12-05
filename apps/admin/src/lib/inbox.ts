import "server-only";
import type { AdminClient } from "@buildx/db/admin";
import type { InboundEmailPayload } from "@buildx/validators";

const ROOT_DOMAIN = "buildxsvce.me";

/** Which shared mailbox an email belongs to: the first recipient on our domain (team@, support@, …). */
export function mailboxFor(email: InboundEmailPayload) {
  const ours = [...email.to, ...email.cc].find((a) =>
    a.address.toLowerCase().endsWith(`@${ROOT_DOMAIN}`),
  );
  return (ours?.address ?? email.to[0]!.address).toLowerCase();
}

/**
 * Store an inbound email in the shared inbox. Threads by In-Reply-To / References
 * (falls back to a new thread). Idempotent on Message-ID, so provider retries are safe.
 */
export async function ingestInboundEmail(db: AdminClient, email: InboundEmailPayload) {
  const { data: dupe } = await db
    .from("inbox_messages")
    .select("id, thread_id")
    .eq("message_id", email.messageId)
    .maybeSingle();
  if (dupe) return { threadId: dupe.thread_id, duplicate: true };

  const refs = [email.inReplyTo, ...email.references].filter((r): r is string => !!r).slice(-20);
  let threadId: string | null = null;
  if (refs.length) {
    const { data: parent } = await db
      .from("inbox_messages")
      .select("thread_id")
      .in("message_id", refs)
      .order("received_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    threadId = parent?.thread_id ?? null;
  }

  const from = email.from.address.toLowerCase();
  const participants = [
    ...new Set([
      from,
      ...email.to.map((a) => a.address.toLowerCase()),
      ...email.cc.map((a) => a.address.toLowerCase()),
    ]),
  ];
  const isSpam = (email.spamScore ?? 0) >= 5;

  if (!threadId) {
    const { data: profile } = await db
      .from("profiles")
      .select("id")
      .eq("email", from)
      .maybeSingle();
    const { data: thread, error } = await db
      .from("inbox_threads")
      .insert({
        subject: email.subject.slice(0, 500),
        mailbox: mailboxFor(email),
        participant_emails: participants,
        profile_id: profile?.id ?? null,
        is_spam: isSpam,
        last_message_at: email.receivedAt,
      })
      .select("id")
      .single();
    if (error) throw error;
    threadId = thread.id;
  } else {
    await db
      .from("inbox_threads")
      .update({ status: "open", last_message_at: email.receivedAt, archived_at: null })
      .eq("id", threadId);
  }

  const { data: message, error } = await db
    .from("inbox_messages")
    .insert({
      thread_id: threadId,
      direction: "inbound",
      message_id: email.messageId,
      in_reply_to: email.inReplyTo ?? null,
      references: email.references,
      from_email: from,
      from_name: email.from.name ?? null,
      to_emails: email.to.map((a) => a.address.toLowerCase()),
      cc_emails: email.cc.map((a) => a.address.toLowerCase()),
      subject: email.subject.slice(0, 998),
      text_body: email.text ?? null,
      html_body: email.html ?? null,
      raw_key: email.rawKey ?? null,
      received_at: email.receivedAt,
    })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") return { threadId, duplicate: true }; // raced with a retry
    throw error;
  }

  if (email.attachments.length) {
    await db.from("inbox_attachments").insert(
      email.attachments.map((a) => ({
        message_id: message.id,
        filename: a.filename,
        content_type: a.contentType,
        size: a.size,
        storage_key: a.key,
      })),
    );
  }
  return { threadId, duplicate: false, isSpam };
}

/** RFC 5322 Message-ID for outbound replies, on our root domain so replies route back to the inbox. */
export function newMessageId() {
  return `<${crypto.randomUUID()}@${ROOT_DOMAIN}>`;
}
