import { describe, expect, it } from "vitest";
import { latestPreview, isPublishRequest } from "@/lib/preview";
import { publishSchema, previewIdSchema } from "@/lib/publish-schema";

describe("Preview publishing", () => {
  it("publishes the preview above rather than chat messages or user code", () => {
    const html = latestPreview([
      { role: "user", content: "private chat" },
      { role: "assistant", content: "```html\n<button>Play</button>\n```" },
      { role: "assistant", content: "Hosting advice" },
      { role: "user", content: "```html\nsecret user code\n```" },
    ]);
    expect(html).toContain("<button>Play</button>");
    expect(html).not.toContain("private chat");
    expect(html).not.toContain("secret user code");
  });
  it("handles publish this app as a publishing action", () => {
    expect(isPublishRequest("publish this app")).toBe(true);
    expect(isPublishRequest("publish preview above")).toBe(true);
    expect(isPublishRequest("How do I publish on Bubble?")).toBe(false);
  });
  it("requires actual generated content and a title", () => {
    expect(publishSchema.safeParse({ title: "Game", html: "<button>Play</button>" }).success).toBe(true);
    expect(publishSchema.safeParse({ title: "", html: "<button>Play</button>" }).success).toBe(false);
    expect(publishSchema.safeParse({ title: "Game", html: "" }).success).toBe(false);
  });
  it("only takes down a page with a real page id", () => {
    expect(previewIdSchema.safeParse({ id: "00000000-0000-4000-8000-000000000000" }).success).toBe(true);
    expect(previewIdSchema.safeParse({ id: "not-a-uuid" }).success).toBe(false);
    expect(previewIdSchema.safeParse({ id: "" }).success).toBe(false);
  });
});