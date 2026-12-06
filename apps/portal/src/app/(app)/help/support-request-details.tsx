"use client";

import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@buildx/ui/components/dialog";
import { Button } from "@buildx/ui/components/button";
import { formatSupportDate, type SupportRequest } from "./support-data";
import { SupportStatusBadge } from "./support-status-badge";

export function SupportRequestDetails({
  request,
  onClose,
}: {
  request: SupportRequest | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {request ? (
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle className="mr-auto">{request.title}</DialogTitle>
              <SupportStatusBadge status={request.status} />
            </div>
            <DialogDescription>
              Request <span className="font-mono">{request.id}</span> · Submitted{" "}
              {formatSupportDate(request.submittedAt, true)}
            </DialogDescription>
          </DialogHeader>

          <dl className="bg-muted/30 grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground text-xs">Request ID</dt>
              <dd className="mt-1 font-mono text-sm">{request.id}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Issue Category</dt>
              <dd className="mt-1 text-sm font-medium">{request.category}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Submitted Date</dt>
              <dd className="mt-1 text-sm font-medium">
                {formatSupportDate(request.submittedAt, true)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Current Status</dt>
              <dd className="mt-1">
                <SupportStatusBadge status={request.status} />
              </dd>
            </div>
          </dl>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Problem Description</h3>
            <p className="text-muted-foreground rounded-lg border p-3 text-sm leading-6 whitespace-pre-wrap">
              {request.description}
            </p>
          </section>

          {request.attachment ? (
            <section className="space-y-2">
              <div>
                <h3 className="text-sm font-semibold">Attached Screenshot</h3>
                <p className="text-muted-foreground mt-1 truncate text-xs">
                  {request.attachment.file.name}
                </p>
              </div>
              <div className="bg-muted/40 overflow-hidden rounded-lg border p-2">
                <Image
                  src={request.attachment.previewUrl}
                  alt={`Screenshot attached to ${request.title}`}
                  width={960}
                  height={720}
                  unoptimized
                  className="max-h-80 w-full rounded-md object-contain"
                />
              </div>
            </section>
          ) : null}

          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Support Response</h3>
            <p className="text-muted-foreground bg-muted/30 rounded-lg border p-3 text-sm leading-6">
              {request.response ??
                "No support response yet. A response will appear here when available."}
            </p>
          </section>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
