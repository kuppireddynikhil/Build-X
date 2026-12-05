import { createPublicClient } from "@buildx/db/public";
import { cacheLife, cacheTag } from "next/cache";
import { siteConfig } from "@/lib/site";

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

async function feed() {
  "use cache";
  cacheLife("hours");
  cacheTag("projects", "posts");
  const db = createPublicClient();
  const [{ data: projects }, { data: posts }] = await Promise.all([
    db
      .from("projects")
      .select("slug, title, tagline, published_at")
      .in("status", ["published", "featured"])
      .order("published_at", { ascending: false })
      .limit(30),
    db
      .from("posts")
      .select("slug, title, excerpt, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(20),
  ]);
  const items = [
    ...(projects ?? []).map((p) => ({
      title: p.title,
      desc: p.tagline,
      url: `${siteConfig.url}/projects/${p.slug}`,
      date: p.published_at,
    })),
    ...(posts ?? []).map((p) => ({
      title: p.title,
      desc: p.excerpt ?? "",
      url: `${siteConfig.url}/blog/${p.slug}`,
      date: p.published_at,
    })),
  ].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(siteConfig.name)}</title><link>${siteConfig.url}</link><description>${esc(siteConfig.description)}</description>
${items
  .map(
    (i) =>
      `<item><title>${esc(i.title)}</title><link>${i.url}</link><guid>${i.url}</guid><description>${esc(i.desc)}</description>${
        i.date ? `<pubDate>${new Date(i.date).toUTCString()}</pubDate>` : ""
      }</item>`,
  )
  .join("\n")}
</channel></rss>`;
}

export async function GET() {
  return new Response(await feed(), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
