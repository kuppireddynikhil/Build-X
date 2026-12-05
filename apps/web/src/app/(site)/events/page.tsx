import { formatDateTime } from "@buildx/utils";
import { EmptyState } from "@buildx/ui/blocks/states";
import { Badge } from "@buildx/ui/components/badge";
import { CalendarDays, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/site-chrome";
import { getUpcomingEvents } from "@/lib/data";

export const metadata: Metadata = {
  title: "Events",
  description:
    "Hackathons, demo days, workshops and build sprints run by BuildX and GDG on Campus SVCE.",
};

export default async function EventsPage() {
  const events = await getUpcomingEvents(24);
  return (
    <Section
      id="events"
      eyebrow="Events"
      title="Upcoming events"
      description="Register from the student portal with your college email."
    >
      {events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming events"
          description="New events are announced here and in the weekly digest."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <li key={e.slug}>
              <Link
                href={`/events/${e.slug}`}
                className="bg-card shadow-card hover:border-primary/50 block h-full rounded-xl border p-5 transition focus-visible:outline-2"
              >
                <Badge variant="outline" className="capitalize">
                  {e.type.replace("_", " ")}
                </Badge>
                <h3 className="mt-3 text-lg font-semibold">{e.title}</h3>
                {e.summary ? (
                  <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">{e.summary}</p>
                ) : null}
                <p className="mt-4 flex items-center gap-2 text-sm">
                  <CalendarDays className="size-4" aria-hidden />
                  {formatDateTime(e.starts_at)}
                </p>
                {e.venue ? (
                  <p className="text-muted-foreground mt-1 flex items-center gap-2 text-sm">
                    <MapPin className="size-4" aria-hidden />
                    {e.venue}
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
