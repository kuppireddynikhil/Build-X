import type { Metadata } from "next";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about BuildX, partnerships or a submission? Get in touch with the team.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1fr_1.2fr]">
      <div className="space-y-4">
        <h1 className="text-headline font-semibold">Contact us</h1>
        <p className="text-muted-foreground">
          Messages go straight to the BuildX team&apos;s shared inbox and become a support ticket,
          so nothing gets lost.
        </p>
        <p className="text-muted-foreground text-sm">
          Prefer email? Write to{" "}
          <a className="underline" href="mailto:team@buildxsvce.me">
            team@buildxsvce.me
          </a>{" "}
          or{" "}
          <a className="underline" href="mailto:support@buildxsvce.me">
            support@buildxsvce.me
          </a>
          .
        </p>
      </div>
      <ContactForm siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""} />
    </div>
  );
}
