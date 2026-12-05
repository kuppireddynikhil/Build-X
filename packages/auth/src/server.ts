import "server-only";
import { createAdminClient } from "@buildx/db/admin";
import { createClient } from "@buildx/db/server";
import { DEV_USER, isDevAuthBypass } from "@buildx/db/dev-bypass";
import type { Json } from "@buildx/db/types";
import { type Permission, PERMISSIONS } from "@buildx/validators";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { type Access, can, isStaff, type RoleAssignment, type Scope } from "./access";

/** Verified user (calls Supabase Auth — never trusts the cookie alone). Deduped per request. */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
});

/** Roles + permissions for the current user, or null when signed out. Deduped per request. */
export const getAccess = cache(async (): Promise<Access | null> => {
  if (isDevAuthBypass()) return devAccess();
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_my_access");
  const parsed = (data ?? {}) as { roles?: RoleAssignment[]; permissions?: Permission[] };
  return {
    userId: user.id,
    email: user.email ?? "",
    roles: parsed.roles ?? [],
    permissions: parsed.permissions ?? [],
  };
});

/** DEV_AUTH_BYPASS: a local super admin holding every permission (never in production). */
function devAccess(): Access {
  const permissions = [...PERMISSIONS];
  return {
    userId: DEV_USER.id,
    email: DEV_USER.email,
    roles: [{ role: "super_admin", department_id: null, institution_id: null, permissions }],
    permissions,
  };
}

/** Page guard: redirects to login when signed out. */
export async function requireAccess(opts: { loginPath?: string; next?: string } = {}) {
  const access = await getAccess();
  if (!access) {
    const login = opts.loginPath ?? "/login";
    redirect(opts.next ? `${login}?next=${encodeURIComponent(opts.next)}` : login);
  }
  return access;
}

/** Page guard: requires a staff role (admin console layout). */
export async function requireStaff() {
  const access = await requireAccess();
  if (!isStaff(access)) redirect("/forbidden");
  return access;
}

/** Page guard: requires a permission (optionally scoped). Redirects to /forbidden otherwise. */
export async function requirePermission(permission: Permission, scope?: Scope) {
  const access = await requireAccess();
  if (!can(access, permission, scope)) redirect("/forbidden");
  return access;
}

export async function requestMeta() {
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null,
    userAgent: h.get("user-agent"),
  };
}

/**
 * Append-only audit trail. Every mutating server action calls this after it succeeds.
 * Uses the service-role client because audit_logs has no insert policy for users.
 */
export async function audit(entry: {
  access: Pick<Access, "userId" | "email">;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  impersonatorId?: string | null;
}) {
  const meta = await requestMeta();
  const { error } = await createAdminClient()
    .from("audit_logs")
    .insert({
      actor_id: entry.access.userId,
      actor_email: entry.access.email,
      impersonator_id: entry.impersonatorId ?? null,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      before: (entry.before ?? null) as Json,
      after: (entry.after ?? null) as Json,
      ip: meta.ip,
      user_agent: meta.userAgent,
    });
  if (error) console.error("[audit] failed to write audit log", error);
}

export { can, isStaff, hasRole } from "./access";
export type { Access, Scope } from "./access";
