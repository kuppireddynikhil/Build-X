import { requireAccess } from "@buildx/auth/server";
import { linkedInAddToProfileUrl, verifyUrl } from "@buildx/certificates";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { EmptyState } from "@buildx/ui/blocks/states";
import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import { formatDate } from "@buildx/utils";
import { Award, Download, Share2 } from "lucide-react";
import type { Metadata } from "next";
import { downloadCertificateAction } from "./actions";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const access = await requireAccess();
  const { data } = await (
    await createClient()
  )
    .from("certificates")
    .select("id, code, title, recipient_name, issued_at, status, pdf_key")
    .eq("recipient_id", access.userId)
    .order("issued_at", { ascending: false });
  const certs = data ?? [];
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://buildxsvce.me";

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Certificates"
        description="Every certificate has a public verification page and a QR code."
      />
      {certs.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates yet"
          description="Ship a project or attend an event to earn one."
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {certs.map((c) => {
            const url = verifyUrl(site, c.code);
            return (
              <li
                key={c.id}
                className="bg-card shadow-card flex flex-col gap-3 rounded-xl border p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{c.title}</p>
                  {c.status === "revoked" ? (
                    <Badge variant="danger">Revoked</Badge>
                  ) : (
                    <Badge variant="success">Valid</Badge>
                  )}
                </div>
                <p className="text-muted-foreground text-sm">
                  Issued {formatDate(c.issued_at)} · <span className="font-mono">{c.code}</span>
                </p>
                <div className="mt-auto flex flex-wrap gap-2">
                  {c.pdf_key && c.status !== "revoked" ? (
                    <form action={downloadCertificateAction.bind(null, c.id)}>
                      <Button size="sm" variant="outline" type="submit">
                        <Download className="size-4" aria-hidden /> PDF
                      </Button>
                    </form>
                  ) : null}
                  <Button asChild size="sm" variant="outline">
                    <a href={url} target="_blank" rel="noreferrer">
                      Verify page
                    </a>
                  </Button>
                  {c.status !== "revoked" ? (
                    <Button asChild size="sm" variant="outline">
                      <a
                        href={linkedInAddToProfileUrl({
                          name: c.title,
                          code: c.code,
                          issuedAt: c.issued_at,
                          url,
                        })}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Share2 className="size-4" aria-hidden /> Add to LinkedIn
                      </a>
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
