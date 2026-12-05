import type { Metadata } from "next";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = {
  title: "Verify a certificate",
  description: "Check that a BuildX certificate is genuine and hasn't been revoked.",
};

export default function VerifyIndexPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="text-headline mb-2 font-semibold">Verify a certificate</h1>
      <p className="text-muted-foreground mb-8">
        Enter the certificate ID printed under the QR code (for example{" "}
        <span className="font-mono">BX-2026-7K3QF9</span>).
      </p>
      <VerifyForm />
    </div>
  );
}
