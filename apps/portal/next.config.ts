import { SECURITY_HEADERS } from "@buildx/auth/csp";
import type { NextConfig } from "next";
import "./load-root-env";
import "./src/env";

/**
 * Student portal (app.buildxsvce.me). Fully dynamic + per-user, so the CSP is nonce-based
 * and set per request in src/proxy.ts (docs/adr/0006-security-headers.md).
 */
const config: NextConfig = {
  transpilePackages: [
    "@buildx/ui",
    "@buildx/db",
    "@buildx/auth",
    "@buildx/utils",
    "@buildx/validators",
    "@buildx/notifications",
    "@buildx/storage",
    "@buildx/certificates",
    "@buildx/analytics",
  ],
  images: { remotePatterns: [{ protocol: "https", hostname: "cdn.buildxsvce.me" }] },
  poweredByHeader: false,
  experimental: { serverActions: { allowedOrigins: ["app.buildxsvce.me"], bodySizeLimit: "2mb" } },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default config;
