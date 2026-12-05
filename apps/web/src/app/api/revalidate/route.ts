import { revalidateTag } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  tags: z
    .array(z.string().regex(/^[a-z0-9:_-]+$/i))
    .min(1)
    .max(20),
});

/**
 * On-demand revalidation called by the admin console after publish/unpublish
 * (Authorization: Bearer REVALIDATE_SECRET).
 */
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  for (const tag of parsed.data.tags) revalidateTag(tag, "max");
  return NextResponse.json({ revalidated: parsed.data.tags });
}
