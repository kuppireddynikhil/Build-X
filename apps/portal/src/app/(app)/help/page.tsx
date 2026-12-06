import { PageHeader } from "@buildx/ui/blocks/page-header";
import type { Metadata } from "next";
import { HelpSupportClient } from "./help-support-client";

export const metadata: Metadata = { title: "Help & Support" };

export default function HelpPage() {
  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Help & Support"
        description="Need help? Report an issue and track your support requests."
      />
      <HelpSupportClient />
    </div>
  );
}
