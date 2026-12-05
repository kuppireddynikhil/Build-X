import { ImageResponse } from "next/og";
import { getProject } from "@/lib/data";

export const alt = "BuildX project";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Auto-generated social card for every published project. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getProject(slug);
  const title = project?.title ?? "BuildX";
  const tagline = project?.tagline ?? "Products built by SVCE students";
  const meta = [project?.department?.code, ...(project?.techs.slice(0, 3) ?? [])]
    .filter(Boolean)
    .join("  ·  ");
  const makers = project?.members
    .map((m) => m.name)
    .slice(0, 3)
    .join(", ");

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "linear-gradient(135deg, #16234a 0%, #1d3270 60%, #3b6cf6 140%)",
        color: "white",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, fontWeight: 700 }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: "white",
            color: "#16234a",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          B
        </div>
        BuildX
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>
          {title}
        </div>
        <div style={{ fontSize: 32, opacity: 0.85, maxWidth: 950 }}>{tagline}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, opacity: 0.8 }}>
        <span>{makers ? `by ${makers}` : "buildxsvce.me"}</span>
        <span>{meta}</span>
      </div>
    </div>,
    size,
  );
}
