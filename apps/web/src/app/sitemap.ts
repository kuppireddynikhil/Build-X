import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/data";
import { siteConfig } from "@/lib/site";

const STATIC = [
  "",
  "/explore",
  "/events",
  "/about",
  "/partners",
  "/blog",
  "/contact",
  "/verify",
  "/legal/privacy",
  "/legal/terms",
  "/legal/code-of-conduct",
  "/legal/cookies",
];

/** Sitemap generated from the database (published projects, public makers, posts). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { projects, makers, posts } = await getSitemapEntries();
  const base = siteConfig.url;
  return [
    ...STATIC.map((path) => ({
      url: `${base}${path}`,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.6,
    })),
    ...projects.map((p) => ({
      url: `${base}/projects/${p.slug}`,
      lastModified: p.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...makers
      .filter((m) => m.handle)
      .map((m) => ({
        url: `${base}/u/${m.handle}`,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
    ...posts.map((p) => ({
      url: `${base}/blog/${p.slug}`,
      lastModified: p.published_at ?? undefined,
      priority: 0.5,
    })),
  ];
}
