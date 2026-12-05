import { Badge } from "@buildx/ui/components/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import { Skeleton } from "@buildx/ui/components/misc";
import { formatDate } from "@buildx/utils";
import { createPublicClient } from "@buildx/db/public";
import { BadgeCheck, ShieldX } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Verify certificate",
  robots: { index: false, follow: false },
};

type Params = Promise<{ id: string }>;

async function hashIp(ip: string | null) {
  if (!ip) return null;
  const data = new TextEncoder().encode(`${ip}|${process.env.UNSUBSCRIBE_SECRET ?? "buildx"}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(digest.slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function Verification({ params }: { params: Params }) {
  const { id } = await params;
  const h = await headers();
  const ipHash = await hashIp(h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null);
  // Not cached on purpose: every lookup is logged in certificate_verifications.
  const { data } = await createPublicClient().rpc("verify_certificate", {
    p_code: decodeURIComponent(id).trim(),
    p_ip_hash: ipHash,
    p_user_agent: h.get("user-agent"),
  });
  const cert = data?.[0];

  if (!cert) {
    return (
      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldX className="text-danger size-5" aria-hidden /> Certificate not found
          </CardTitle>
          <CardDescription>
            No certificate matches <span className="font-mono">{decodeURIComponent(id)}</span>.
            Check the ID printed under the QR code.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const valid = cert.status === "valid";
  return (
    <Card className={valid ? "border-success/40" : "border-danger/40"}>
      <CardHeader>
        <div className="flex items-center gap-2">
          {valid ? (
            <BadgeCheck className="text-success size-6" aria-hidden />
          ) : (
            <ShieldX className="text-danger size-6" aria-hidden />
          )}
          <Badge variant={valid ? "success" : "danger"}>
            {valid ? "Valid certificate" : "Revoked"}
          </Badge>
        </div>
        <CardTitle className="pt-2 text-2xl">{cert.recipient_name}</CardTitle>
        <CardDescription className="text-base">{cert.title}</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Certificate ID</dt>
            <dd className="font-mono">{cert.code}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Issued</dt>
            <dd>{formatDate(cert.issued_at, "long")}</dd>
          </div>
          {cert.event_title ? (
            <div>
              <dt className="text-muted-foreground">Event</dt>
              <dd>{cert.event_title}</dd>
            </div>
          ) : null}
          {cert.project_title ? (
            <div>
              <dt className="text-muted-foreground">Project</dt>
              <dd>{cert.project_title}</dd>
            </div>
          ) : null}
          {!valid && cert.revoked_at ? (
            <div>
              <dt className="text-muted-foreground">Revoked</dt>
              <dd>{formatDate(cert.revoked_at, "long")}</dd>
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Integrity hash</dt>
            <dd className="font-mono text-xs break-all">{cert.hash}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export default function VerifyPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-headline mb-2 font-semibold">Certificate verification</h1>
      <p className="text-muted-foreground mb-8">
        BuildX certificates are issued by GDG on Campus SVCE and CSM, SVCE.{" "}
        <Link href="/verify" className="underline">
          Verify another
        </Link>
        .
      </p>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
        <Verification params={params} />
      </Suspense>
    </div>
  );
}
