import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@buildx/db/admin";
import { getEmailProvider } from "@buildx/email";
import { runJobsWithin } from "@buildx/jobs";
import { NextResponse } from "next/server";

/**
 * Serverless replacement for an always-on worker (free on Vercel Hobby).
 * Supabase pg_cron + pg_net POST here every minute when there is queued work
 * (migration 20261201000010_jobs_http_trigger.sql). Each call drains the email outbox and the
 * certificates queue until idle or the time budget runs out; the next tick picks up the rest.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  const header = req.headers.get("authorization") ?? "";
  if (!secret || secret.length < 32) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = createAdminClient();
  const { data: run } = await db
    .from("job_runs")
    .insert({ job: "cron:jobs", status: "running" })
    .select("id")
    .single();
  try {
    const summary = await runJobsWithin(
      {
        db,
        provider: getEmailProvider(process.env),
        unsubscribeSecret: process.env.UNSUBSCRIBE_SECRET,
        siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://buildxsvce.me",
        appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "https://app.buildxsvce.me",
        certificateHashSecret: process.env.CERTIFICATE_HMAC_SECRET ?? "",
      },
      (maxDuration - 5) * 1000,
    );
    if (run)
      await db
        .from("job_runs")
        .update({ status: "succeeded", finished_at: new Date().toISOString(), meta: summary })
        .eq("id", run.id);
    return NextResponse.json(summary);
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    if (run)
      await db
        .from("job_runs")
        .update({
          status: "failed",
          finished_at: new Date().toISOString(),
          error: error.slice(0, 2000),
        })
        .eq("id", run.id);
    console.error("[cron:jobs] failed", e);
    return NextResponse.json({ error: "Job run failed" }, { status: 500 });
  }
}
