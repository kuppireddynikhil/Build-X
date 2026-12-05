import { buildCsp, createNonce } from "@buildx/auth/csp";
import { updateSession } from "@buildx/auth/proxy";
import { type NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  // Webhooks (signatures) and cron (bearer secret) authenticate themselves, not with cookies.
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/webhooks/") || pathname.startsWith("/api/cron/"))
    return NextResponse.next();

  const nonce = createNonce();
  const csp = buildCsp({
    nonce,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  });
  return updateSession(request, {
    publicPaths: ["/login", "/forbidden"],
    loginPath: "/login",
    requireStaff: true,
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
