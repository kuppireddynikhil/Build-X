import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { EmptyState, ErrorState } from "@buildx/ui/blocks/states";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import { Card } from "@buildx/ui/components/card";
import { ArrowRight, ArrowUpRight, CalendarDays, Clock, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EventBannerImage } from "./event-card-image";

export const metadata: Metadata = { title: "Events" };
export const dynamic = "force-dynamic";

const IST = "Asia/Kolkata";

function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatEventDate(startsAt: string, endsAt: string) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const dateFmt = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: IST,
  });
  const startStr = dateFmt.format(start);
  const endStr = dateFmt.format(end);
  return startStr === endStr ? startStr : `${startStr} – ${endStr}`;
}

function formatEventTimings(startsAt: string, endsAt: string) {
  const timeFmt = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: IST,
  });
  return `${timeFmt.format(new Date(startsAt))} – ${timeFmt.format(new Date(endsAt))} IST`;
}

type EventRow = {
  id: string;
  slug: string;
  title: string;
  type: string;
  summary: string | null;
  starts_at: string;
  ends_at: string;
  venue: string | null;
  is_online: boolean;
  cover_url: string | null;
  registration_url: string | null;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
};

function EventHorizontalCard({
  event,
  registrationStatus,
  isCompleted,
  nowMs,
}: {
  event: EventRow;
  registrationStatus?: string;
  isCompleted: boolean;
  nowMs: number;
}) {
  const externalUrl = safeExternalUrl(event.registration_url);
  const internalHref = event.slug ? `/events/${encodeURIComponent(event.slug)}` : null;
  const venueLabel = event.venue?.trim() ? event.venue : event.is_online ? "Online" : "SVCE Campus";
  const typeLabel = event.type.replace(/_/g, " ");

  const opensAt = event.registration_opens_at
    ? new Date(event.registration_opens_at).getTime()
    : null;
  const closesAt = event.registration_closes_at
    ? new Date(event.registration_closes_at).getTime()
    : null;
  const registrationOpen =
    !isCompleted &&
    (opensAt === null || nowMs >= opensAt) &&
    (closesAt === null || nowMs <= closesAt);

  return (
    <Card className="hover:border-primary/40 overflow-hidden p-4 transition-colors sm:p-5">
      <div className="flex flex-col-reverse gap-4 md:flex-row md:items-stretch md:gap-6">
        {/* Left section (~65% on desktop) */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 md:w-[65%]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="capitalize">
                {typeLabel}
              </Badge>
              {registrationStatus && registrationStatus !== "cancelled" ? (
                <StatusBadge status={registrationStatus} />
              ) : null}
              {isCompleted ? <Badge variant="muted">Completed</Badge> : null}
            </div>

            <h2 className="text-lg leading-snug font-semibold tracking-tight">{event.title}</h2>

            {event.summary ? (
              <p className="text-muted-foreground line-clamp-2 text-sm">{event.summary}</p>
            ) : null}
          </div>

          <div className="text-muted-foreground grid gap-1.5 text-sm">
            <p className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{venueLabel}</span>
            </p>
            <p className="flex items-center gap-2">
              <CalendarDays className="size-4 shrink-0" aria-hidden />
              <span>{formatEventDate(event.starts_at, event.ends_at)}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="size-4 shrink-0" aria-hidden />
              <span>{formatEventTimings(event.starts_at, event.ends_at)}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            {!isCompleted && externalUrl ? (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-brand inline-flex items-center gap-1 text-sm font-medium hover:underline"
              >
                Register Now
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            ) : null}

            {internalHref ? (
              <Link
                href={internalHref}
                className="text-primary inline-flex items-center gap-1 text-sm font-medium hover:underline"
              >
                {!externalUrl &&
                registrationOpen &&
                (!registrationStatus || registrationStatus === "cancelled")
                  ? "Register Now"
                  : "View Event"}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            ) : null}
          </div>
        </div>

        {/* Right section (~35% on desktop, stacked above on mobile) */}
        <div className="w-full shrink-0 md:w-[35%]">
          <EventBannerImage
            src={safeExternalUrl(event.cover_url)}
            alt={`${event.title} banner`}
            fallbackLabel={typeLabel}
          />
        </div>
      </div>
    </Card>
  );
}

async function fetchPortalEvents(userId: string) {
  const supabase = await createClient();
  const [eventsRes, regsRes] = await Promise.all([
    supabase
      .from("events")
      .select(
        "id, slug, title, type, summary, starts_at, ends_at, venue, is_online, cover_url, registration_url, registration_opens_at, registration_closes_at",
      )
      .eq("status", "published")
      .is("deleted_at", null)
      .order("starts_at", { ascending: true }),
    supabase.from("event_registrations").select("event_id, status").eq("profile_id", userId),
  ]);
  const nowMs = Date.now();
  return { eventsRes, regsRes, nowMs, nowIso: new Date(nowMs).toISOString() };
}

export default async function EventsPage() {
  const access = await requireAccess();
  const { eventsRes, regsRes, nowMs, nowIso } = await fetchPortalEvents(access.userId);

  if (eventsRes.error) {
    return (
      <div className="max-w-5xl">
        <PageHeader
          title="Events"
          description="Discover upcoming workshops, hackathons, exhibitions and innovation opportunities from Build-X."
        />
        <ErrorState
          title="Couldn't load events"
          description="We ran into a database error while fetching published events."
          action={
            <Button asChild variant="outline">
              <Link href="/events">Try again</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const allEvents = (eventsRes.data ?? []) as EventRow[];
  const regMap = new Map((regsRes.data ?? []).map((r) => [r.event_id, r.status]));

  const upcoming = allEvents.filter((e) => e.ends_at >= nowIso);
  const completed = allEvents
    .filter((e) => e.ends_at < nowIso)
    .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Events"
        description="Discover upcoming workshops, hackathons, exhibitions and innovation opportunities from Build-X."
      />

      <section aria-labelledby="upcoming-events-heading" className="space-y-4">
        <h2 id="upcoming-events-heading" className="sr-only">
          Upcoming events
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming events"
            description="New workshops, hackathons and Build-X activities will appear here once announced."
          />
        ) : (
          <ul className="grid gap-4">
            {upcoming.map((event) => (
              <li key={event.id}>
                <EventHorizontalCard
                  event={event}
                  registrationStatus={regMap.get(event.id)}
                  isCompleted={false}
                  nowMs={nowMs}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {completed.length > 0 ? (
        <section aria-labelledby="completed-events-heading" className="space-y-4">
          <h2 id="completed-events-heading" className="text-lg font-semibold tracking-tight">
            Past events
          </h2>
          <ul className="grid gap-4">
            {completed.map((event) => (
              <li key={event.id}>
                <EventHorizontalCard
                  event={event}
                  registrationStatus={regMap.get(event.id)}
                  isCompleted
                  nowMs={nowMs}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
