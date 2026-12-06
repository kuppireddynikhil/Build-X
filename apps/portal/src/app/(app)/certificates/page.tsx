import { requireAccess } from "@buildx/auth/server";
import { linkedInAddToProfileUrl, linkedInShareUrl, verifyUrl } from "@buildx/certificates";
import { createClient } from "@buildx/db/server";
import { PageHeader } from "@buildx/ui/blocks/page-header";
import { EmptyState, ErrorState } from "@buildx/ui/blocks/states";
import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import { Award } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { type CertificateCardItem, CertificateGallery } from "./certificate-gallery";

export const metadata: Metadata = { title: "My Certificates" };

export default async function CertificatesPage() {
  const access = await requireAccess();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("certificates")
    .select(
      "id, code, title, recipient_name, issued_at, status, pdf_key, template_id, event_id, project_id",
    )
    .eq("recipient_id", access.userId)
    .eq("status", "valid")
    .order("issued_at", { ascending: false });

  if (error) {
    return (
      <div className="max-w-6xl">
        <PageHeader
          title="My Certificates"
          description="View, celebrate and share your achievements earned through Build-X."
        />
        <ErrorState
          title="Couldn't load your certificates"
          description="We ran into a database error while retrieving your earned certificates."
          action={
            <Button asChild variant="outline">
              <Link href="/certificates">Try again</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const certs = data ?? [];
  const templateIds = [...new Set(certs.map((c) => c.template_id))];
  const eventIds = [...new Set(certs.map((c) => c.event_id).filter((id): id is string => !!id))];
  const projectIds = [
    ...new Set(certs.map((c) => c.project_id).filter((id): id is string => !!id)),
  ];

  const [{ data: templates }, { data: events }, { data: projects }] = await Promise.all([
    templateIds.length
      ? supabase.from("certificate_templates").select("id, width, height").in("id", templateIds)
      : Promise.resolve({ data: [] as { id: string; width: number; height: number }[] }),
    eventIds.length
      ? supabase.from("events").select("id, title").in("id", eventIds)
      : Promise.resolve({ data: [] as { id: string; title: string }[] }),
    projectIds.length
      ? supabase.from("projects").select("id, title").in("id", projectIds)
      : Promise.resolve({ data: [] as { id: string; title: string }[] }),
  ]);

  const templateMap = new Map((templates ?? []).map((t) => [t.id, t]));
  const eventMap = new Map((events ?? []).map((e) => [e.id, e.title]));
  const projectMap = new Map((projects ?? []).map((p) => [p.id, p.title]));
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://buildxsvce.me";

  const items: CertificateCardItem[] = certs.map((c) => {
    const template = templateMap.get(c.template_id);
    const publicUrl = verifyUrl(site, c.code);
    const associationLabel =
      (c.event_id ? eventMap.get(c.event_id) : undefined) ??
      (c.project_id ? projectMap.get(c.project_id) : undefined) ??
      null;

    return {
      id: c.id,
      code: c.code,
      title: c.title,
      recipientName: c.recipient_name,
      issuedAt: c.issued_at,
      status: c.status,
      hasFile: Boolean(c.pdf_key),
      issuerName: "BuildX — GDG on Campus SVCE",
      associationLabel,
      width: template?.width ?? 842,
      height: template?.height ?? 595,
      verifyUrl: publicUrl,
      linkedInShareUrl: linkedInShareUrl(publicUrl),
      linkedInAddUrl: linkedInAddToProfileUrl({
        name: c.title,
        code: c.code,
        issuedAt: c.issued_at,
        url: publicUrl,
      }),
    };
  });

  return (
    <div className="max-w-6xl">
      <PageHeader
        title="My Certificates"
        description="View, celebrate and share your achievements earned through Build-X."
        actions={
          <Badge variant="secondary" className="px-3 py-1 text-xs">
            <Award className="size-3.5" aria-hidden />
            {items.length} {items.length === 1 ? "valid certificate" : "valid certificates"}
          </Badge>
        }
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Award}
          title="Your achievements start here"
          description="Certificates earned through BuildX projects, events and recognized activities will appear here."
        />
      ) : (
        <CertificateGallery items={items} />
      )}
    </div>
  );
}
