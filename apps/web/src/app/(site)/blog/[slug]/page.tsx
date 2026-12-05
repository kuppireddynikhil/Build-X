import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog post",
  description: "A post from the BuildX blog.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <PlaceholderPage
        title="Blog post"
        description="A post from the BuildX blog."
        team="web"
        issue="WEB-16"
        capabilities={[
          "Sanitised body_html render",
          "Reading time + author card",
          "OG image + Article JSON-LD",
        ]}
      />
    </div>
  );
}
