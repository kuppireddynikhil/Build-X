import { getAccess } from "@buildx/auth/server";
import { createClient } from "@buildx/db/server";
import { getPrivateObject } from "@buildx/storage";
import { NextResponse } from "next/server";
import { z } from "zod";

const uuidSchema = z.uuid();

async function resolveCertificateAsset(certificateId: string) {
  const parsedId = uuidSchema.safeParse(certificateId);
  if (!parsedId.success) {
    return { ok: false as const, status: 400, message: "Invalid certificate identifier." };
  }

  const access = await getAccess();
  if (!access) {
    return { ok: false as const, status: 401, message: "Authentication required." };
  }

  const supabase = await createClient();
  const { data: cert, error } = await supabase
    .from("certificates")
    .select("id, code, pdf_key, status")
    .eq("id", parsedId.data)
    .eq("recipient_id", access.userId)
    .eq("status", "valid")
    .maybeSingle();

  if (error) {
    return { ok: false as const, status: 500, message: "Failed to load certificate record." };
  }
  if (!cert) {
    return { ok: false as const, status: 404, message: "Certificate not found." };
  }
  if (!cert.pdf_key) {
    return { ok: false as const, status: 404, message: "Certificate asset is not available yet." };
  }

  return { ok: true as const, cert };
}

export async function HEAD(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const resolved = await resolveCertificateAsset(id);
  if (!resolved.ok) {
    return new NextResponse(null, { status: resolved.status });
  }
  try {
    const obj = await getPrivateObject(resolved.cert.pdf_key!);
    if (!obj) return new NextResponse(null, { status: 404 });
    return new NextResponse(null, {
      status: 200,
      headers: {
        "Content-Type": obj.contentType,
        "Content-Length": String(obj.contentLength),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const resolved = await resolveCertificateAsset(id);
  if (!resolved.ok) {
    return NextResponse.json({ error: resolved.message }, { status: resolved.status });
  }

  const download = new URL(req.url).searchParams.get("download") === "1";

  try {
    const obj = await getPrivateObject(resolved.cert.pdf_key!);
    if (!obj) {
      return NextResponse.json(
        { error: "Certificate file was not found in storage." },
        { status: 404 },
      );
    }
    const ext = obj.contentType.startsWith("image/")
      ? obj.contentType.split("/")[1] || "png"
      : "pdf";
    const filename = `BuildX-${resolved.cert.code.replace(/[^A-Za-z0-9_-]/g, "")}.${ext}`;

    return new NextResponse(Buffer.from(obj.bytes), {
      status: 200,
      headers: {
        "Content-Type": obj.contentType,
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Certificate storage is currently unavailable." },
      { status: 503 },
    );
  }
}
