import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Legal",
  description: "Privacy policy, terms, code of conduct and cookie policy.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <PlaceholderPage
        title="Legal"
        description="Privacy policy, terms, code of conduct and cookie policy."
        team="web"
        issue="WEB-17"
        capabilities={[
          "Render content_pages rows (slugs: privacy, terms, code-of-conduct, cookies)",
          "Last-updated date + version history",
          "Reviewed by CSM, SVCE before launch",
        ]}
      />
    </div>
  );
}

export function generateStaticParams() {
  return ["privacy", "terms", "code-of-conduct", "cookies"].map((doc) => ({ doc }));
}
