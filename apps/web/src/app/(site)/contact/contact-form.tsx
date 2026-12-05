"use client";

import { Button } from "@buildx/ui/components/button";
import { FormField } from "@buildx/ui/components/form-field";
import { Input, Textarea } from "@buildx/ui/components/input";
import Script from "next/script";
import { useActionState } from "react";
import { type ContactState, submitContactAction } from "./actions";

export function ContactForm({ siteKey }: { siteKey: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(
    submitContactAction,
    null,
  );
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];

  if (state?.ok) {
    return (
      <div role="status" className="border-success/40 bg-success/5 rounded-xl border p-6">
        <p className="font-medium">{state.message}</p>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="bg-card shadow-card grid gap-5 rounded-xl border p-6"
      noValidate
    >
      <FormField id="name" label="Name" error={err("name")}>
        <Input name="name" autoComplete="name" required />
      </FormField>
      <FormField id="email" label="Email" error={err("email")}>
        <Input name="email" type="email" autoComplete="email" required />
      </FormField>
      <FormField id="subject" label="Subject" error={err("subject")}>
        <Input name="subject" required />
      </FormField>
      <FormField id="message" label="Message" error={err("message")}>
        <Textarea name="message" rows={6} required />
      </FormField>
      {siteKey ? (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
          <div className="cf-turnstile" data-sitekey={siteKey} data-theme="auto" />
        </>
      ) : null}
      {state && !state.ok ? (
        <p role="alert" className="text-danger text-sm font-medium">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
