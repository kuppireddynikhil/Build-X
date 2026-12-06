"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import * as React from "react";
import {
  INITIAL_SUPPORT_REQUESTS,
  type NewSupportRequest,
  type SupportRequest,
} from "./support-data";
import { ReportProblemForm } from "./report-problem-form";
import { SupportRequestDetails } from "./support-request-details";
import { SupportRequestsList } from "./support-requests-list";

export function HelpSupportClient() {
  const [requests, setRequests] = React.useState(INITIAL_SUPPORT_REQUESTS);
  const [selectedRequest, setSelectedRequest] = React.useState<SupportRequest | null>(null);
  const nextRequestNumber = React.useRef(INITIAL_SUPPORT_REQUESTS.length + 1);
  const attachmentUrls = React.useRef<string[]>([]);

  React.useEffect(
    () => () => attachmentUrls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );

  function submitRequest(newRequest: NewSupportRequest) {
    const attachment = newRequest.attachment
      ? {
          file: newRequest.attachment,
          previewUrl: URL.createObjectURL(newRequest.attachment),
        }
      : undefined;
    if (attachment) attachmentUrls.current.push(attachment.previewUrl);

    const request: SupportRequest = {
      ...newRequest,
      attachment,
      id: `BX-${String(nextRequestNumber.current).padStart(3, "0")}`,
      submittedAt: new Date().toISOString(),
      status: "Submitted",
    };
    nextRequestNumber.current += 1;
    setRequests((current) => [request, ...current]);
  }

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section id="report-problem" className="scroll-mt-6" aria-labelledby="report-problem-title">
        <Card>
          <CardHeader>
            <CardTitle id="report-problem-title">Report a Problem</CardTitle>
            <CardDescription>
              Tell us what happened and we’ll help you get back on track.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ReportProblemForm onSubmit={submitRequest} />
          </CardContent>
        </Card>
      </section>

      <section id="support-requests" aria-labelledby="support-requests-title">
        <Card>
          <CardHeader>
            <CardTitle id="support-requests-title">My Support Requests</CardTitle>
            <CardDescription>
              View the status and details of issues you have reported.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SupportRequestsList requests={requests} onViewDetails={setSelectedRequest} />
          </CardContent>
        </Card>
      </section>

      <SupportRequestDetails request={selectedRequest} onClose={() => setSelectedRequest(null)} />
    </div>
  );
}
