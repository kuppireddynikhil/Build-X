import { describe, expect, it } from "vitest";
import { mailboxFor, newMessageId } from "./inbox";
import { sanitizeEmailHtml } from "./sanitize-email";

const base = {
  provider: "cloudflare" as const,
  messageId: "<m@x>",
  references: [],
  from: { address: "a@gmail.com" },
  cc: [],
  subject: "Hi",
  receivedAt: "2026-12-04T10:00:00.000Z",
  attachments: [],
};

describe("mailboxFor", () => {
  it("picks our own address even when it isn't first", () => {
    expect(
      mailboxFor({
        ...base,
        to: [{ address: "friend@gmail.com" }, { address: "Support@buildxsvce.me" }],
      }),
    ).toBe("support@buildxsvce.me");
  });
});

describe("newMessageId", () => {
  it("is an RFC 5322 id on our root domain (so replies route back)", () => {
    expect(newMessageId()).toMatch(/^<[0-9a-f-]{36}@buildxsvce\.me>$/);
  });
});

describe("sanitizeEmailHtml", () => {
  it("removes scripts, event handlers and javascript: links", () => {
    const out = sanitizeEmailHtml(
      `<p onclick="steal()">Hi</p><script>alert(1)</script><img src=x onerror="alert(1)"><a href="javascript:alert(1)">x</a><iframe src="https://evil"></iframe>`,
    );
    expect(out).not.toMatch(/script|onclick|onerror|javascript:|iframe/i);
    expect(out).toContain("<p");
  });
  it("forces links to open safely in a new tab", () => {
    expect(sanitizeEmailHtml(`<a href="https://buildxsvce.me">x</a>`)).toContain(
      'rel="noopener noreferrer nofollow"',
    );
  });
});
