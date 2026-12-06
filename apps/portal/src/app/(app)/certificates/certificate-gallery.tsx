"use client";

import { Badge } from "@buildx/ui/components/badge";
import { Button } from "@buildx/ui/components/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@buildx/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@buildx/ui/components/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@buildx/ui/components/dropdown-menu";
import { Skeleton } from "@buildx/ui/components/misc";
import { toast } from "@buildx/ui/components/sonner";
import { StatusBadge } from "@buildx/ui/blocks/status-badge";
import { formatDate } from "@buildx/utils";
import {
  Award,
  Building2,
  CalendarDays,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileWarning,
  Share2,
} from "lucide-react";
import * as React from "react";

export type CertificateCardItem = {
  id: string;
  code: string;
  title: string;
  recipientName: string;
  issuedAt: string;
  status: "valid" | "revoked";
  hasFile: boolean;
  issuerName: string;
  associationLabel: string | null;
  width: number;
  height: number;
  verifyUrl: string;
  linkedInShareUrl: string;
  linkedInAddUrl: string;
};

type AssetProbeState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; contentType: string; src: string }
  | { status: "unavailable"; reason: string };

function suggestedCaption(title: string) {
  return `Excited to share that I have earned the ${title} through Build-X! Looking forward to continuing my learning and innovation journey.`;
}

function useCertificateAsset(certId: string | null, hasFile: boolean): AssetProbeState {
  const [probe, setProbe] = React.useState<{
    key: string;
    state: AssetProbeState;
  } | null>(null);

  const key = certId && hasFile ? certId : "";

  React.useEffect(() => {
    if (!key) return;

    let cancelled = false;
    const src = `/api/certificates/${encodeURIComponent(key)}/file`;
    fetch(src, { method: "HEAD" })
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
          setProbe({
            key,
            state: {
              status: "unavailable",
              reason:
                res.status === 503
                  ? "Certificate storage is currently unavailable."
                  : "Certificate file could not be loaded.",
            },
          });
          return;
        }
        const contentType = res.headers.get("content-type") ?? "application/pdf";
        setProbe({ key, state: { status: "ready", contentType, src } });
      })
      .catch(() => {
        if (!cancelled) {
          setProbe({
            key,
            state: { status: "unavailable", reason: "Failed to retrieve certificate preview." },
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [key]);

  if (!certId || !hasFile) {
    return { status: "unavailable", reason: "Certificate file is not attached yet." };
  }
  if (!probe || probe.key !== key) {
    return { status: "loading" };
  }
  return probe.state;
}

function CertificateAssetViewer({
  cert,
  compact = false,
}: {
  cert: CertificateCardItem;
  compact?: boolean;
}) {
  const asset = useCertificateAsset(cert.id, cert.hasFile);
  const ratioStyle = { aspectRatio: `${cert.width} / ${cert.height}` };

  if (asset.status === "loading" || asset.status === "idle") {
    return (
      <div
        style={ratioStyle}
        className="bg-muted/50 flex w-full items-center justify-center rounded-lg border"
      >
        <div className="flex flex-col items-center gap-2 p-4 text-center">
          <Skeleton className="h-6 w-32" />
          <span className="text-muted-foreground text-xs">Loading certificate…</span>
        </div>
      </div>
    );
  }

  if (asset.status === "unavailable") {
    return (
      <div
        style={ratioStyle}
        className="bg-muted/30 flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center"
      >
        {compact ? (
          <Award className="text-muted-foreground size-8" aria-hidden />
        ) : (
          <FileWarning className="text-muted-foreground size-9" aria-hidden />
        )}
        <p className="text-sm font-medium">{cert.title}</p>
        <p className="text-muted-foreground max-w-xs text-xs">
          {asset.reason} Use the public verification link to view official credential details.
        </p>
      </div>
    );
  }

  if (asset.contentType.startsWith("image/")) {
    return (
      <div
        style={ratioStyle}
        className="bg-muted/20 relative w-full overflow-hidden rounded-lg border"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset.src}
          alt={`${cert.title} certificate for ${cert.recipientName}`}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      style={ratioStyle}
      className="bg-muted/20 relative w-full overflow-hidden rounded-lg border"
    >
      <iframe
        title={`${cert.title} certificate preview`}
        src={`${asset.src}#toolbar=${compact ? 0 : 1}&navpanes=0&scrollbar=${compact ? 0 : 1}&view=Fit`}
        tabIndex={compact ? -1 : 0}
        className={`h-full w-full border-0 ${compact ? "pointer-events-none" : ""}`}
      />
    </div>
  );
}

export function CertificateGallery({ items }: { items: CertificateCardItem[] }) {
  const [selected, setSelected] = React.useState<CertificateCardItem | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  async function copyText(text: string, label: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success(label);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast.error("Couldn't copy to clipboard.");
    }
  }

  function openLinkedInShare(item: CertificateCardItem) {
    if (item.status !== "valid" || !item.verifyUrl) {
      toast.error("This certificate is not eligible for public sharing.");
      return;
    }
    window.open(item.linkedInShareUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((cert) => (
          <li key={cert.id} className="flex">
            <Card className="hover:border-primary/40 flex w-full flex-col overflow-hidden py-0 transition-colors">
              <button
                type="button"
                onClick={() => setSelected(cert)}
                className="group focus-visible:ring-ring block w-full cursor-pointer border-b p-3 text-left focus-visible:ring-2 focus-visible:outline-none"
                aria-label={`View ${cert.title} certificate`}
              >
                <div className="relative overflow-hidden rounded-lg">
                  <CertificateAssetViewer cert={cert} compact />
                  <div className="bg-background/85 text-foreground pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                    <Eye className="size-3.5" aria-hidden /> Preview
                  </div>
                </div>
              </button>

              <CardHeader className="pt-4 pb-0">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="line-clamp-2 text-base leading-snug">
                    {cert.title}
                  </CardTitle>
                  <StatusBadge status={cert.status} />
                </div>
              </CardHeader>

              <CardContent className="grid gap-1.5 pt-2 text-xs">
                {cert.associationLabel ? (
                  <p className="text-foreground/90 truncate font-medium">{cert.associationLabel}</p>
                ) : null}
                <p className="text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{cert.issuerName}</span>
                </p>
                <p className="text-muted-foreground flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 shrink-0" aria-hidden />
                  <span>Issued {formatDate(cert.issuedAt)}</span>
                </p>
                <p className="text-muted-foreground font-mono text-[11px]">{cert.code}</p>
              </CardContent>

              <CardFooter className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3 pb-4">
                <Button
                  type="button"
                  size="sm"
                  variant="default"
                  onClick={() => setSelected(cert)}
                  className="flex-1"
                >
                  <Eye className="size-4" aria-hidden /> View Certificate
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label={`Share ${cert.title}`}
                    >
                      <Share2 className="size-4" aria-hidden /> Share
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onSelect={() => openLinkedInShare(cert)}>
                      <ExternalLink className="size-4" aria-hidden />
                      Share on LinkedIn
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <a href={cert.linkedInAddUrl} target="_blank" rel="noopener noreferrer">
                        <Award className="size-4" aria-hidden />
                        Add to LinkedIn profile
                      </a>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() =>
                        copyText(cert.verifyUrl, "Verification link copied", `link-${cert.id}`)
                      }
                    >
                      {copiedId === `link-${cert.id}` ? (
                        <Check className="size-4" aria-hidden />
                      ) : (
                        <Copy className="size-4" aria-hidden />
                      )}
                      Copy verification link
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() =>
                        copyText(
                          suggestedCaption(cert.title),
                          "Suggested LinkedIn caption copied",
                          `cap-${cert.id}`,
                        )
                      }
                    >
                      <Copy className="size-4" aria-hidden />
                      Copy suggested caption
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardFooter>
            </Card>
          </li>
        ))}
      </ul>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
          {selected ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <StatusBadge status={selected.status} />
                  <Badge variant="outline" className="font-mono text-xs">
                    {selected.code}
                  </Badge>
                </div>
                <DialogTitle className="pt-1 text-xl">{selected.title}</DialogTitle>
                <DialogDescription>
                  Awarded to {selected.recipientName} by {selected.issuerName} on{" "}
                  {formatDate(selected.issuedAt, "long")}
                  {selected.associationLabel ? ` · ${selected.associationLabel}` : ""}
                </DialogDescription>
              </DialogHeader>

              <CertificateAssetViewer cert={selected} />

              <div className="bg-muted/40 grid gap-2 rounded-lg border p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">Suggested LinkedIn post caption</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={() =>
                      copyText(
                        suggestedCaption(selected.title),
                        "Suggested LinkedIn caption copied",
                        `modal-cap-${selected.id}`,
                      )
                    }
                  >
                    <Copy className="size-3.5" aria-hidden /> Copy caption
                  </Button>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  {suggestedCaption(selected.title)}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" onClick={() => openLinkedInShare(selected)}>
                    <Share2 className="size-4" aria-hidden /> Share on LinkedIn
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      copyText(
                        selected.verifyUrl,
                        "Verification link copied",
                        `modal-link-${selected.id}`,
                      )
                    }
                  >
                    <Copy className="size-4" aria-hidden /> Copy Certificate Link
                  </Button>
                  <Button asChild variant="outline">
                    <a href={selected.linkedInAddUrl} target="_blank" rel="noopener noreferrer">
                      Add to LinkedIn Profile
                    </a>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selected.hasFile ? (
                    <Button asChild variant="outline">
                      <a
                        href={`/api/certificates/${encodeURIComponent(selected.id)}/file?download=1`}
                      >
                        <Download className="size-4" aria-hidden /> Download
                      </a>
                    </Button>
                  ) : null}
                  <Button asChild variant="secondary">
                    <a href={selected.verifyUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="size-4" aria-hidden /> Verify Page
                    </a>
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
