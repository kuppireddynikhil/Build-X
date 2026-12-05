import type { SupabaseClient } from "@supabase/supabase-js";
import { type TableParams, tableRange } from "@buildx/utils";
import type { Database, Tables } from "../database.types";

type Client = SupabaseClient<Database>;

export async function getProfile(client: Client, id: string) {
  const { data, error } = await client.from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listDepartments(client: Client) {
  const { data, error } = await client
    .from("departments")
    .select("id, code, name, institution_id")
    .eq("is_active", true)
    .order("code");
  if (error) throw error;
  return data ?? [];
}

export type StudentRow = Pick<
  Tables<"profiles">,
  | "id"
  | "email"
  | "full_name"
  | "handle"
  | "graduation_year"
  | "roll_number"
  | "status"
  | "created_at"
  | "onboarded_at"
  | "department_id"
> & { department: string | null };

const STUDENT_SORTABLE = new Set(["full_name", "email", "graduation_year", "created_at"]);

export async function listStudentsForAdmin(client: Client, params: TableParams) {
  // Inner-join on user_roles so the filter runs in SQL (no unbounded `id in (...)` list in the URL).
  // The FK hint is needed because user_roles has two FKs to profiles (user_id, granted_by).
  let query = client
    .from("profiles")
    .select(
      "id, email, full_name, handle, graduation_year, roll_number, status, created_at, onboarded_at, department_id, user_roles!user_roles_user_id_fkey!inner(role)",
      { count: "exact" },
    )
    .eq("user_roles.role", "student")
    .is("deleted_at", null);
  if (params.q) {
    const q = params.q.replace(/[%_,()]/g, "");
    query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,roll_number.ilike.%${q}%`);
  }
  if (params.filters.department?.length)
    query = query.in("department_id", params.filters.department);
  if (params.filters.status?.length)
    query = query.in("status", params.filters.status as ("active" | "pending" | "suspended")[]);
  const sort =
    params.sort && STUDENT_SORTABLE.has(params.sort.id)
      ? params.sort
      : { id: "created_at", desc: true };
  query = query.order(sort.id as "created_at", { ascending: !sort.desc });

  const [from, to] = tableRange(params);
  const { data: raw, count, error } = await query.range(from, to);
  if (error) throw error;
  // Hand-written types carry no relationships; `pnpm db:types` makes this cast unnecessary.
  const data = (raw ?? []) as unknown as Omit<StudentRow, "department">[];
  const deptIds = [...new Set(data.map((r) => r.department_id).filter((d): d is string => !!d))];
  const { data: depts } = deptIds.length
    ? await client.from("departments").select("id, code").in("id", deptIds)
    : { data: [] as { id: string; code: string }[] };
  const code = new Map((depts ?? []).map((d) => [d.id, d.code]));
  return {
    items: data.map(({ ...r }) => ({
      ...r,
      department: r.department_id ? (code.get(r.department_id) ?? null) : null,
    })),
    total: count ?? 0,
  };
}
