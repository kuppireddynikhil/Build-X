"use client";

import { Button } from "@buildx/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@buildx/ui/components/select";
import { Eye, Inbox } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import {
  SUPPORT_STATUSES,
  formatSupportDate,
  type SupportRequest,
  type SupportStatus,
} from "./support-data";
import { SupportStatusBadge } from "./support-status-badge";

type StatusFilter = SupportStatus | "all";

export function SupportRequestsList({
  requests,
  onViewDetails,
}: {
  requests: SupportRequest[];
  onViewDetails: (request: SupportRequest) => void;
}) {
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const filteredRequests =
    statusFilter === "all"
      ? requests
      : requests.filter((request) => request.status === statusFilter);

  return (
    <div className="space-y-4">
      {requests.length > 0 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">
            {requests.length} {requests.length === 1 ? "request" : "requests"}
          </p>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              if (value === "all") {
                setStatusFilter("all");
                return;
              }
              const status = SUPPORT_STATUSES.find((item) => item === value);
              if (status) setStatusFilter(status);
            }}
          >
            <SelectTrigger className="w-44" aria-label="Filter requests by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {SUPPORT_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {requests.length === 0 ? (
        <div className="bg-muted/40 flex flex-col items-center rounded-xl border border-dashed px-5 py-10 text-center">
          <span className="bg-primary/10 text-primary mb-3 flex size-11 items-center justify-center rounded-full">
            <Inbox className="size-5" aria-hidden />
          </span>
          <h3 className="font-semibold">No support requests yet.</h3>
          <p className="text-muted-foreground mt-1 max-w-sm text-sm">
            If you face any problem while using BuildXB, submit a request and track its progress
            here.
          </p>
          <Button asChild size="sm" className="mt-4">
            <Link href="#report-problem">Report a Problem</Link>
          </Button>
        </div>
      ) : filteredRequests.length > 0 ? (
        <ul className="grid gap-3">
          {filteredRequests.map((request) => (
            <li key={request.id}>
              <article className="bg-card shadow-card flex flex-col gap-3 rounded-xl border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-muted-foreground font-mono text-xs">{request.id}</p>
                    <h3 className="mt-1 leading-snug font-semibold">{request.title}</h3>
                  </div>
                  <SupportStatusBadge status={request.status} />
                </div>
                <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span>{request.category}</span>
                  <span aria-hidden>·</span>
                  <time dateTime={request.submittedAt}>
                    {formatSupportDate(request.submittedAt)}
                  </time>
                </div>
                <div className="flex justify-end border-t pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onViewDetails(request)}
                  >
                    <Eye className="size-4" aria-hidden />
                    View Details
                  </Button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <div className="bg-muted/40 rounded-xl border border-dashed px-4 py-8 text-center">
          <p className="font-medium">No requests match this status.</p>
          <Button type="button" variant="link" size="sm" onClick={() => setStatusFilter("all")}>
            Clear filter
          </Button>
        </div>
      )}
    </div>
  );
}
