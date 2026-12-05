import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Team",
  description: "A student team and the products they've shipped.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <PlaceholderPage
        title="Team"
        description="A student team and the products they've shipped."
        team="web"
        issue="WEB-13"
        capabilities={[
          "Team header with members (public_profiles)",
          "Published projects grid",
          "OG image",
        ]}
      />
    </div>
  );
}
