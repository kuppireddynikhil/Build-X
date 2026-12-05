import { can, requirePermission } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { EmptyState } from "@buildx/ui/blocks/states";
import { Badge } from "@buildx/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@buildx/ui/components/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@buildx/ui/components/table";
import { formatDate } from "@buildx/utils";
import { Award } from "lucide-react";
import type { Metadata } from "next";
import { IssueForm, RevokeButton } from "./certificate-forms";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesAdminPage() {
  const access = await requirePermission("certificates:read");
  const supabase = await createClient();
  const [{ data: certs }, { data: templates }, { data: events }] = await Promise.all([
    supabase
      .from("certificates")
      .select("id, code, title, recipient_name, issued_at, status")
      .order("issued_at", { ascending: false })
      .limit(50),
    supabase.from("certificate_templates").select("id, name").eq("is_active", true),
    supabase.from("events").select("id, title").order("starts_at", { ascending: false }).limit(50),
  ]);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://buildxsvce.me";

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Certificates"
        description="Issue in bulk, verify and revoke. Every certificate has a public page at /verify/<code>."
      />
      {can(access, "certificates:issue") ? (
        <IssueForm templates={templates ?? []} events={events ?? []} />
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Recently issued</CardTitle>
        </CardHeader>
        <CardContent>
          {certs?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {certs.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs">
                      <a
                        className="underline"
                        href={`${site}/verify/${c.code}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {c.code}
                      </a>
                    </TableCell>
                    <TableCell>{c.recipient_name}</TableCell>
                    <TableCell>{c.title}</TableCell>
                    <TableCell>{formatDate(c.issued_at)}</TableCell>
                    <TableCell>
                      {c.status === "valid" ? (
                        <Badge variant="success">Valid</Badge>
                      ) : (
                        <Badge variant="danger">Revoked</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {c.status === "valid" && can(access, "certificates:revoke") ? (
                        <RevokeButton certificateId={c.id} />
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState icon={Award} title="No certificates issued yet" />
          )}
        </CardContent>
      </Card>
      {/* TODO(admin): template designer (certificate_templates.fields + background upload), filters, CSV export. */}
    </div>
  );
}
