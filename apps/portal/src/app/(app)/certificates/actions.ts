"use server";

import { requireAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { createSignedDownloadUrl } from "@buildx/storage";
import { notFound, redirect } from "next/navigation";

/** Redirects to a 60-second signed URL for the caller's own certificate PDF (private R2 bucket). */
export async function downloadCertificateAction(certificateId: string) {
  const access = await requireAccess();
  const { data: cert } = await (
    await createClient()
  )
    .from("certificates")
    .select("code, pdf_key, status")
    .eq("id", certificateId)
    .eq("recipient_id", access.userId)
    .maybeSingle();
  if (!cert?.pdf_key || cert.status === "revoked") notFound();
  redirect(
    await createSignedDownloadUrl(cert.pdf_key, {
      expiresIn: 60,
      filename: `BuildX-${cert.code}.pdf`,
    }),
  );
}
