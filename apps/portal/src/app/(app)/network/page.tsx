import { PageHeader } from "@buildx/ui/blocks/page-header";
import type { Metadata } from "next";
import { NetworkClient } from "./network-client";

export const metadata: Metadata = { title: "Network" };

export default function NetworkPage() {
  return (
    <div className="max-w-6xl">
      <PageHeader title="Network" description="Connect with makers across departments." />
      <NetworkClient />
    </div>
  );
}
