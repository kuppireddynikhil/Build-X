import { Badge, type BadgeVariant } from "@buildx/ui/components/badge";
import type { SupportStatus } from "./support-data";

const STATUS_VARIANTS = {
  Submitted: "info",
  "In Progress": "warning",
  Resolved: "success",
  Closed: "muted",
} satisfies Record<SupportStatus, BadgeVariant>;

export function SupportStatusBadge({ status }: { status: SupportStatus }) {
  return <Badge variant={STATUS_VARIANTS[status]}>{status}</Badge>;
}
