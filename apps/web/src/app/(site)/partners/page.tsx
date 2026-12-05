import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Partners",
  description: "Organisations that back BuildX — and how to become one.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <PlaceholderPage
        title="Partners"
        description="Organisations that back BuildX — and how to become one."
        team="web"
        issue="WEB-14"
        capabilities={[
          "Partner logos by tier from partners table",
          "Partner enquiry form → crm_leads (Turnstile)",
          "Sponsorship deck download (R2 signed URL)",
        ]}
      />
    </div>
  );
}
