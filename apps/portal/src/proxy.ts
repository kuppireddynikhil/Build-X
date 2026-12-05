import { buildCsp, createNonce } from "@buildx/auth/csp";
import { updateSession } from "@buildx/auth/proxy";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const nonce = createNonce();
  const csp = buildCsp({
    nonce,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
    extraConnect: ["https://eu.i.posthog.com"],
  });
  return updateSession(request, {
    publicPaths: ["/login", "/auth", "/forbidden"],
    loginPath: "/login",
    afterLoginPath: "/",
    requestHeaders: { "x-nonce": nonce, "Content-Security-Policy": csp },
    responseHeaders: { "Content-Security-Policy": csp },
  });
}

export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|robots.txt|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
