import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Event",
  description: "Event details, agenda, speakers and registration.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <PlaceholderPage
        title="Event"
        description="Event details, agenda, speakers and registration."
        team="web"
        issue="WEB-12"
        capabilities={[
          "Cached event detail by slug (cacheTag event:slug)",
          "Agenda + speakers from event_sessions",
          "Register CTA deep-linking to the portal",
          "Add-to-calendar (.ics) route",
          "JSON-LD Event schema",
        ]}
      />
    </div>
  );
}
