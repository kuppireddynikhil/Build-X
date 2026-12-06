import "server-only";
import { env } from "@/env";

/** Trigger on-demand revalidation on apps/web when a student updates a public profile. */
export async function revalidateSite(tags: string[]) {
  if (!env.REVALIDATE_SECRET) return;
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_SITE_URL}/api/revalidate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.REVALIDATE_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tags }),
    });
    if (!res.ok) console.error("[revalidateSite] failed", res.status);
  } catch (e) {
    console.error("[revalidateSite] error", e);
  }
}
