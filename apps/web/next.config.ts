import { SECURITY_HEADERS } from "@buildx/auth/csp";
import type { NextConfig } from "next";
import "./load-root-env";
import "./src/env";

/**
 * Public site: statically cached with Cache Components, so it uses a static CSP
 * (no per-request nonce). See docs/adr/0006-security-headers.md.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://eu-assets.i.posthog.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://cdn.buildxsvce.me",
  "font-src 'self' data:",
  `connect-src 'self' ${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""} https://eu.i.posthog.com`,
  "frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: [
    "@buildx/ui",
    "@buildx/db",
    "@buildx/utils",
    "@buildx/validators",
    "@buildx/certificates",
    "@buildx/email",
    "@buildx/analytics",
  ],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.buildxsvce.me" }],
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [...SECURITY_HEADERS, { key: "Content-Security-Policy", value: CSP }],
      },
    ];
  },
};

export default config;
