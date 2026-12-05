/**
 * Supabase connection settings shared by every client factory.
 * Apps validate these env vars with t3-env; this module only reads them.
 */
export function supabaseUrl() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
  return url;
}

export function supabasePublishableKey() {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set");
  return key;
}

/**
 * Auth cookies are scoped to the parent domain (".buildxsvce.me") so a session is shared by
 * buildxsvce.me, app.buildxsvce.me and admin.buildxsvce.me. Unset locally (localhost shares cookies across ports).
 */
export function authCookieOptions() {
  const domain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN || undefined;
  return {
    name: "bx-auth",
    domain,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}
