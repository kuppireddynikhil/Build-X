/**
 * Only allow same-origin relative redirects, plus the admin console origin
 * (admin.buildxsvce.me signs in through the portal; the session cookie is shared on .buildxsvce.me).
 * Prevents open redirects via ?next=.
 */
export function safeNext(next: string | null | undefined, fallback = "/") {
  if (!next) return fallback;
  if (next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")) return next;
  const admin = process.env.NEXT_PUBLIC_ADMIN_URL;
  if (admin) {
    try {
      const target = new URL(next);
      if (target.origin === new URL(admin).origin) return target.toString();
    } catch {
      /* not a URL */
    }
  }
  return fallback;
}
