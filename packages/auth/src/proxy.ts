import { authCookieOptions, supabasePublishableKey, supabaseUrl } from "@buildx/db/config";
import { isDevAuthBypass } from "@buildx/db/dev-bypass";
import type { Database } from "@buildx/db/types";
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export type ProxyOptions = {
  /** Path prefixes reachable without a session. */
  publicPaths: string[];
  loginPath?: string;
  /** Only users whose JWT has is_staff=true (admin console). Server layouts re-check. */
  requireStaff?: boolean;
  /** Where to send signed-in users that hit the login page. */
  afterLoginPath?: string;
  /** Extra request headers forwarded to the app (e.g. x-nonce + CSP for nonce-based CSP). */
  requestHeaders?: Record<string, string>;
  /** Extra response headers (e.g. Content-Security-Policy). */
  responseHeaders?: Record<string, string>;
};

function isPublic(pathname: string, publicPaths: string[]) {
  return publicPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Used by every app's `src/proxy.ts`: refreshes the Supabase session cookie and
 * redirects signed-out / unauthorized users. Uses getClaims() (verified JWT), never the raw cookie.
 */
export async function updateSession(request: NextRequest, opts: ProxyOptions) {
  const next = () => {
    const headers = new Headers(request.headers);
    for (const [k, v] of Object.entries(opts.requestHeaders ?? {})) headers.set(k, v);
    const res = NextResponse.next({ request: { headers } });
    for (const [k, v] of Object.entries(opts.responseHeaders ?? {})) res.headers.set(k, v);
    return res;
  };
  let response = next();
  const loginPath = opts.loginPath ?? "/login";

  // DEV_AUTH_BYPASS (local only): everyone is a signed-in super admin; skip the login screen.
  if (isDevAuthBypass()) {
    if (request.nextUrl.pathname === loginPath) {
      const url = request.nextUrl.clone();
      url.pathname = opts.afterLoginPath ?? "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return response;
  }

  const supabase = createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = next();
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Do not run code between createServerClient and getClaims (session refresh happens here).
  const { data } = await supabase.auth.getClaims();
  const claims = (data?.claims ?? null) as (Record<string, unknown> & { sub?: string }) | null;
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string, withNext = false) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = withNext ? `?next=${encodeURIComponent(pathname + search)}` : "";
    const res = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) res.cookies.set(c);
    return res;
  };

  if (!claims?.sub) {
    return isPublic(pathname, opts.publicPaths) ? response : redirectTo(loginPath, true);
  }
  if (pathname === loginPath && opts.afterLoginPath) return redirectTo(opts.afterLoginPath);
  if (
    opts.requireStaff &&
    claims.is_staff !== true &&
    !isPublic(pathname, opts.publicPaths) &&
    pathname !== "/forbidden"
  ) {
    return redirectTo("/forbidden");
  }
  return response;
}
