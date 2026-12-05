import { PlaceholderPage } from "@buildx/ui/blocks/placeholder-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog",
  description: "Stories, launches and build logs from the BuildX community.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <PlaceholderPage
        title="Blog"
        description="Stories, launches and build logs from the BuildX community."
        team="web"
        issue="WEB-15"
        capabilities={[
          "Paginated posts list (status=published)",
          "Tag filter via nuqs",
          "RSS already served at /rss.xml",
        ]}
      />
    </div>
  );
}
