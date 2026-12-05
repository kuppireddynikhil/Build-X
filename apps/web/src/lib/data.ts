import { createPublicClient } from "@buildx/db/public";
import {
  getPublishedProjectBySlug,
  listShowcaseProjects,
  type ShowcaseSort,
} from "@buildx/db/queries/projects";
import { cacheLife, cacheTag } from "next/cache";

/**
 * Cached, cookie-less reads for the public site (Cache Components).
 * Admin "publish" actions call revalidateTag("projects") via /api/revalidate.
 * Every function degrades to empty data so a DB outage never breaks the static shell.
 */
export async function getPublicStats() {
  "use cache";
  cacheLife("hours");
  cacheTag("stats");
  try {
    const { data } = await createPublicClient().rpc("public_stats");
    return (data ?? { projects: 0, makers: 0, departments: 0 }) as {
      projects: number;
      makers: number;
      departments: number;
    };
  } catch {
    return { projects: 0, makers: 0, departments: 0 };
  }
}

export async function getFeaturedProjects() {
  "use cache";
  cacheLife("hours");
  cacheTag("projects");
  try {
    const featured = await listShowcaseProjects(createPublicClient(), {
      sort: "trending",
      perPage: 6,
    });
    return featured.items;
  } catch {
    return [];
  }
}

export async function searchShowcase(params: {
  q?: string;
  departments?: string[];
  sort?: ShowcaseSort;
  page?: number;
}) {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");
  try {
    return await listShowcaseProjects(createPublicClient(), {
      q: params.q,
      departmentCodes: params.departments,
      sort: params.sort,
      page: params.page,
      perPage: 12,
    });
  } catch {
    return { items: [], total: 0, page: 1, perPage: 12 };
  }
}

export async function getProject(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("projects", `project:${slug}`);
  try {
    return await getPublishedProjectBySlug(createPublicClient(), slug);
  } catch {
    return null;
  }
}

export async function getDepartments() {
  "use cache";
  cacheLife("days");
  cacheTag("departments");
  try {
    const { data } = await createPublicClient()
      .from("departments")
      .select("code, name")
      .eq("is_active", true)
      .order("code");
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getUpcomingEvents(limit = 3) {
  "use cache";
  cacheLife("hours");
  cacheTag("events");
  try {
    const { data } = await createPublicClient()
      .from("events")
      .select("slug, title, type, summary, starts_at, venue")
      .eq("status", "published")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at")
      .limit(limit);
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getMaker(handle: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("profiles", `maker:${handle}`);
  try {
    const db = createPublicClient();
    const { data: profile } = await db
      .from("public_profiles")
      .select("*")
      .eq("handle", handle)
      .maybeSingle();
    if (!profile?.id) return null;
    const { data: memberships } = await db
      .from("project_members")
      .select("project_id")
      .eq("profile_id", profile.id);
    const ids = (memberships ?? []).map((m) => m.project_id);
    const { data: projects } = ids.length
      ? await db
          .from("projects")
          .select("slug, title, tagline, status")
          .in("id", ids)
          .in("status", ["published", "featured"])
      : { data: [] };
    return { profile, projects: projects ?? [] };
  } catch {
    return null;
  }
}

export async function getSitemapEntries() {
  "use cache";
  cacheLife("hours");
  cacheTag("projects", "profiles");
  try {
    const db = createPublicClient();
    const [{ data: projects }, { data: makers }, { data: posts }] = await Promise.all([
      db
        .from("projects")
        .select("slug, updated_at")
        .in("status", ["published", "featured"])
        .limit(5000),
      db.from("public_profiles").select("handle").limit(5000),
      db.from("posts").select("slug, published_at").eq("status", "published").limit(1000),
    ]);
    return { projects: projects ?? [], makers: makers ?? [], posts: posts ?? [] };
  } catch {
    return { projects: [], makers: [], posts: [] };
  }
}
