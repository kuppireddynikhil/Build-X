import type { SupabaseClient } from "@supabase/supabase-js";
import { type TableParams, tableRange } from "@buildx/utils";
import type { Database, ProjectStatus, Tables } from "../database.types";

type Client = SupabaseClient<Database>;

export const SHOWCASE_STATUSES: ProjectStatus[] = ["published", "featured"];

export type ShowcaseSort = "trending" | "newest" | "upvoted";

export type ShowcaseCard = Pick<
  Tables<"projects">,
  | "id"
  | "slug"
  | "title"
  | "tagline"
  | "cover_url"
  | "kind"
  | "status"
  | "upvote_count"
  | "published_at"
  | "department_id"
> & { department?: { code: string; name: string } | null; techs: string[] };

const CARD_COLUMNS =
  "id, slug, title, tagline, cover_url, kind, status, upvote_count, published_at, department_id" as const;

async function attachCardMeta(
  client: Client,
  rows: Omit<ShowcaseCard, "department" | "techs">[],
): Promise<ShowcaseCard[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const deptIds = [...new Set(rows.map((r) => r.department_id))];
  const [{ data: depts }, { data: links }] = await Promise.all([
    client.from("departments").select("id, code, name").in("id", deptIds),
    client.from("project_tech_stacks").select("project_id, tech_stack_id").in("project_id", ids),
  ]);
  const techIds = [...new Set((links ?? []).map((l) => l.tech_stack_id))];
  const { data: techs } = techIds.length
    ? await client.from("tech_stacks").select("id, name").in("id", techIds)
    : { data: [] as { id: string; name: string }[] };
  const techName = new Map((techs ?? []).map((t) => [t.id, t.name]));
  const deptById = new Map((depts ?? []).map((d) => [d.id, { code: d.code, name: d.name }]));
  return rows.map((r) => ({
    ...r,
    department: deptById.get(r.department_id) ?? null,
    techs: (links ?? [])
      .filter((l) => l.project_id === r.id)
      .map((l) => techName.get(l.tech_stack_id))
      .filter((n): n is string => !!n),
  }));
}

/** Public showcase listing (anon client friendly). */
export async function listShowcaseProjects(
  client: Client,
  opts: {
    q?: string;
    departmentCodes?: string[];
    sort?: ShowcaseSort;
    page?: number;
    perPage?: number;
    featuredOnly?: boolean;
  } = {},
) {
  const perPage = opts.perPage ?? 12;
  const page = Math.max(1, opts.page ?? 1);
  let query = client
    .from("projects")
    .select(CARD_COLUMNS, { count: "exact" })
    .in("status", opts.featuredOnly ? ["featured"] : SHOWCASE_STATUSES)
    .is("deleted_at", null);

  if (opts.q) query = query.textSearch("search", opts.q, { type: "websearch", config: "english" });
  if (opts.departmentCodes?.length) {
    const { data: depts } = await client
      .from("departments")
      .select("id")
      .in("code", opts.departmentCodes);
    query = query.in(
      "department_id",
      (depts ?? []).map((d) => d.id),
    );
  }
  query =
    opts.sort === "upvoted"
      ? query.order("upvote_count", { ascending: false })
      : opts.sort === "trending"
        ? query
            .order("featured_at", { ascending: false, nullsFirst: false })
            .order("upvote_count", { ascending: false })
        : query.order("published_at", { ascending: false, nullsFirst: false });

  const [from, to] = tableRange({ page, perPage });
  const { data, count, error } = await query.range(from, to);
  if (error) throw error;
  return { items: await attachCardMeta(client, data ?? []), total: count ?? 0, page, perPage };
}

export type ProjectDetail = Tables<"projects"> & {
  department: { code: string; name: string } | null;
  members: {
    id: string;
    name: string;
    handle: string | null;
    avatarUrl: string | null;
    role: "lead" | "member";
  }[];
  techs: string[];
  tags: { name: string; slug: string; kind: string }[];
};

async function hydrateProject(client: Client, project: Tables<"projects">): Promise<ProjectDetail> {
  const [{ data: dept }, { data: members }, { data: techLinks }, { data: tagLinks }] =
    await Promise.all([
      client.from("departments").select("code, name").eq("id", project.department_id).maybeSingle(),
      client.from("project_members").select("profile_id, role").eq("project_id", project.id),
      client.from("project_tech_stacks").select("tech_stack_id").eq("project_id", project.id),
      client.from("project_tags").select("tag_id").eq("project_id", project.id),
    ]);
  const memberIds = (members ?? []).map((m) => m.profile_id);
  const [{ data: profiles }, { data: techs }, { data: tags }] = await Promise.all([
    memberIds.length
      ? client
          .from("public_profiles")
          .select("id, full_name, handle, avatar_url")
          .in("id", memberIds)
      : Promise.resolve({
          data: [] as {
            id: string;
            full_name: string | null;
            handle: string | null;
            avatar_url: string | null;
          }[],
        }),
    techLinks?.length
      ? client
          .from("tech_stacks")
          .select("name")
          .in(
            "id",
            techLinks.map((t) => t.tech_stack_id),
          )
      : Promise.resolve({ data: [] as { name: string }[] }),
    tagLinks?.length
      ? client
          .from("tags")
          .select("name, slug, kind")
          .in(
            "id",
            tagLinks.map((t) => t.tag_id),
          )
      : Promise.resolve({ data: [] as { name: string; slug: string; kind: string }[] }),
  ]);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return {
    ...project,
    department: dept ?? null,
    members: (members ?? []).map((m) => {
      const p = byId.get(m.profile_id);
      return {
        id: m.profile_id,
        name: p?.full_name ?? "BuildX maker",
        handle: p?.handle ?? null,
        avatarUrl: p?.avatar_url ?? null,
        role: m.role,
      };
    }),
    techs: (techs ?? []).map((t) => t.name),
    tags: tags ?? [],
  };
}

export async function getPublishedProjectBySlug(client: Client, slug: string) {
  const { data, error } = await client
    .from("projects")
    .select("*")
    .eq("slug", slug)
    .in("status", SHOWCASE_STATUSES)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data ? hydrateProject(client, data) : null;
}

/** Any project the caller can see under RLS (portal detail, admin review). */
export async function getProjectById(client: Client, id: string) {
  const { data, error } = await client
    .from("projects")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data ? hydrateProject(client, data) : null;
}

export async function listMyProjects(client: Client, userId: string) {
  const { data: memberships } = await client
    .from("project_members")
    .select("project_id")
    .eq("profile_id", userId);
  const ids = (memberships ?? []).map((m) => m.project_id);
  if (!ids.length) return [];
  const { data, error } = await client
    .from("projects")
    .select("id, slug, title, tagline, status, kind, updated_at, submitted_at")
    .in("id", ids)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getStatusHistory(client: Client, projectId: string) {
  const { data, error } = await client
    .from("project_status_history")
    .select("id, from_status, to_status, note, actor_id, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export type ApprovalRow = Pick<
  Tables<"projects">,
  | "id"
  | "slug"
  | "title"
  | "status"
  | "kind"
  | "submitted_at"
  | "department_id"
  | "assigned_reviewer_id"
  | "updated_at"
> & { department: string | null; owner: string | null };

const APPROVAL_SORTABLE = new Set(["title", "status", "submitted_at", "updated_at"]);

/** Admin approvals table (server-side pagination, sorting, search, facets). */
export async function listProjectsForAdmin(client: Client, params: TableParams) {
  let query = client
    .from("projects")
    .select(
      "id, slug, title, status, kind, submitted_at, department_id, assigned_reviewer_id, updated_at, owner_id",
      { count: "exact" },
    )
    .is("deleted_at", null);

  const statuses = params.filters.status as ProjectStatus[] | undefined;
  if (statuses?.length) query = query.in("status", statuses);
  if (params.filters.department?.length)
    query = query.in("department_id", params.filters.department);
  if (params.q) query = query.ilike("title", `%${params.q.replace(/[%_]/g, "")}%`);
  const sort =
    params.sort && APPROVAL_SORTABLE.has(params.sort.id)
      ? params.sort
      : { id: "submitted_at", desc: true };
  query = query.order(sort.id as "submitted_at", { ascending: !sort.desc, nullsFirst: false });

  const [from, to] = tableRange(params);
  const { data, count, error } = await query.range(from, to);
  if (error) throw error;

  const rows = data ?? [];
  const deptIds = [...new Set(rows.map((r) => r.department_id))];
  const ownerIds = [...new Set(rows.map((r) => r.owner_id))];
  const [{ data: depts }, { data: owners }] = await Promise.all([
    deptIds.length
      ? client.from("departments").select("id, code").in("id", deptIds)
      : Promise.resolve({ data: [] as { id: string; code: string }[] }),
    ownerIds.length
      ? client.from("profiles").select("id, full_name").in("id", ownerIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
  ]);
  const dept = new Map((depts ?? []).map((d) => [d.id, d.code]));
  const owner = new Map((owners ?? []).map((o) => [o.id, o.full_name]));
  const items: ApprovalRow[] = rows.map(({ owner_id, ...r }) => ({
    ...r,
    department: dept.get(r.department_id) ?? null,
    owner: owner.get(owner_id) ?? null,
  }));
  return { items, total: count ?? 0 };
}
