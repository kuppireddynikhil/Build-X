import { SECURITY_HEADERS } from "@buildx/auth/csp";
import type { NextConfig } from "next";
import "./load-root-env";
import "./src/env";

/** Admin console (admin.buildxsvce.me). Nonce CSP is set per request in src/proxy.ts. */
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
    "@buildx/email",
    "@buildx/analytics",
    "@buildx/jobs",
  ],
  // PDF rendering (certificates) runs in the cron route; keep react-pdf out of the server bundle.
  serverExternalPackages: ["@react-pdf/renderer"],
  images: { remotePatterns: [{ protocol: "https", hostname: "cdn.buildxsvce.me" }] },
  poweredByHeader: false,
  experimental: {
    serverActions: { allowedOrigins: ["admin.buildxsvce.me"], bodySizeLimit: "4mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [...SECURITY_HEADERS, { key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default config;
