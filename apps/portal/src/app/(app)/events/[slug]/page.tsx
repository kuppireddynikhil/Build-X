import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@buildx/ui/components/card";
import { ArrowUpRight, CalendarDays, Clock, MapPin, Ticket, Users } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventBannerImage } from "../event-card-image";
import { EventRegistrationControls } from "./register-button";

const IST = "Asia/Kolkata";

function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function stripHtmlToParagraphs(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("title")
    .eq("slug", decodeURIComponent(slug))
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();
  return { title: data?.title ?? "Event" };
}

async function fetchEventDetail(slug: string, userId: string) {
  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select(
      "id, slug, title, type, summary, description_html, starts_at, ends_at, venue, is_online, capacity, registration_opens_at, registration_closes_at, registration_url, cover_url",
    )
    .eq("slug", decodeURIComponent(slug))
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (!event) return null;

  const { data: reg } = await supabase
    .from("event_registrations")
    .select("status, ticket_code")
    .eq("event_id", event.id)
    .eq("profile_id", userId)
    .maybeSingle();

  return { event, reg, nowMs: Date.now() };
}

export default async function EventDetailPage({ params }: PageProps<"/events/[slug]">) {
  const { slug } = await params;
  const access = await requireAccess();
  const loaded = await fetchEventDetail(slug, access.userId);
  if (!loaded) notFound();
  const { event, reg, nowMs } = loaded;

  const dateFmt = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: IST,
  });
  const timeFmt = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: IST,
  });

  const externalUrl = safeExternalUrl(event.registration_url);
  const isCompleted = new Date(event.ends_at).getTime() < nowMs;
  const opensAt = event.registration_opens_at
    ? new Date(event.registration_opens_at).getTime()
    : null;
  const closesAt = event.registration_closes_at
    ? new Date(event.registration_closes_at).getTime()
    : null;

  let canRegister = true;
  let disabledReason: string | undefined;
  if (isCompleted) {
    canRegister = false;
    disabledReason = "This event has already ended.";
  } else if (opensAt !== null && nowMs < opensAt) {
    canRegister = false;
    disabledReason = `Registration opens on ${dateFmt.format(new Date(opensAt))}.`;
  } else if (closesAt !== null && nowMs > closesAt) {
    canRegister = false;
    disabledReason = "Registration for this event has closed.";
  }

  const descriptionParagraphs = event.description_html
    ? stripHtmlToParagraphs(event.description_html)
    : [];
  const typeLabel = event.type.replace(/_/g, " ");

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title={event.title}
        description={event.summary ?? undefined}
        breadcrumbs={[{ label: "Events", href: "/events" }, { label: event.title }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="capitalize">
              {typeLabel}
            </Badge>
            {reg?.status && reg.status !== "cancelled" ? <StatusBadge status={reg.status} /> : null}
          </div>
        }
      />

      <div className="overflow-hidden rounded-xl">
        <EventBannerImage
          src={safeExternalUrl(event.cover_url)}
          alt={`${event.title} banner`}
          fallbackLabel={typeLabel}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>About this event</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            {descriptionParagraphs.length > 0 ? (
              descriptionParagraphs.map((para, idx) => <p key={idx}>{para}</p>)
            ) : event.summary ? (
              <p>{event.summary}</p>
            ) : (
              <p className="text-muted-foreground">Details will be announced soon.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Schedule & registration</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm">
            <div className="text-muted-foreground grid gap-2">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {event.venue?.trim() ? event.venue : event.is_online ? "Online" : "SVCE Campus"}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{dateFmt.format(new Date(event.starts_at))}</span>
              </p>
              <p className="flex items-start gap-2">
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {timeFmt.format(new Date(event.starts_at))} –{" "}
                  {timeFmt.format(new Date(event.ends_at))} IST
                </span>
              </p>
              {event.capacity ? (
                <p className="flex items-start gap-2">
                  <Users className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>Capacity: {event.capacity} seats</span>
                </p>
              ) : null}
            </div>

            {reg?.ticket_code && reg.status !== "cancelled" ? (
              <div className="bg-muted/50 rounded-lg border p-3">
                <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <Ticket className="size-3.5" aria-hidden /> Your ticket code
                </p>
                <p className="mt-1 font-mono text-sm font-semibold">{reg.ticket_code}</p>
              </div>
            ) : null}

            {externalUrl && !isCompleted ? (
              <Button asChild>
                <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                  Register Now <ArrowUpRight className="size-4" aria-hidden />
                </a>
              </Button>
            ) : (
              <EventRegistrationControls
                eventId={event.id}
                status={reg?.status ?? null}
                canRegister={canRegister}
                disabledReason={disabledReason}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
