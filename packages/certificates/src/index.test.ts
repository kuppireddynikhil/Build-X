import { describe, expect, it } from "vitest";
import {
  certificateHash,
  generateCertificateCode,
  linkedInAddToProfileUrl,
  linkedInShareUrl,
} from "./index";

describe("certificates", () => {
  it("generates readable unique codes", () => {
    const a = generateCertificateCode();
    expect(a).toMatch(/^BX-\d{4}-[2-9A-HJ-NP-Z]{6}$/);
    expect(generateCertificateCode()).not.toBe(a);
  });
  it("hash is deterministic and changes with any field", async () => {
    const base = {
      code: "BX-2026-AAAAAA",
      recipientId: "u1",
      title: "Winner",
      issuedAt: "2026-12-01T00:00:00Z",
    };
    const h1 = await certificateHash("s", base);
    expect(await certificateHash("s", base)).toBe(h1);
    expect(await certificateHash("s", { ...base, title: "Participant" })).not.toBe(h1);
  });
  it("builds a LinkedIn add-to-profile link", () => {
    expect(
      linkedInAddToProfileUrl({
        name: "Winner",
        code: "BX-1",
        issuedAt: "2026-12-01",
        url: "https://buildxsvce.me/verify/BX-1",
      }),
    ).toContain("certId=BX-1");
  });
  it("builds a LinkedIn offsite share link", () => {
    expect(linkedInShareUrl("https://buildxsvce.me/verify/BX-1")).toBe(
      "https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fbuildxsvce.me%2Fverify%2FBX-1",
    );
  });
});
