import { beforeEach, describe, expect, it } from "vitest";
import { archiveChatSchema, conversationSchema } from "@/lib/archive-schema";
import { readChatBackup, saveChatBackup } from "@/lib/chat-backup";
import { latestPreview } from "@/lib/preview";
import { withoutLastAnswer } from "@/lib/chat-history";

describe("archives and reply recovery", () => {
  beforeEach(() => localStorage.clear());
  it("preserves the AI and complete conversation in a restorable archive", () => {
    const chat = { ai: "gemini", messages: [{ role: "user", content: "Build my project" }, { role: "assistant", content: "Saved code" }] };
    const archive = archiveChatSchema.parse({ ...chat, title: "My project" });
    expect(conversationSchema.parse(archive)).toEqual(chat);
  });
  it("keeps account and version backups isolated", () => {
    saveChatBackup("owner:1.12", [{ key: 2, ai: "chatgpt", messages: [{ role: "user", content: "Keep this conversation" }] }], 2);
    expect(readChatBackup("owner:1.12")?.tabs[0]?.messages[0]?.content).toBe("Keep this conversation");
    expect(readChatBackup("other:1.12")).toBeNull();
    expect(readChatBackup("owner:1.0")).toBeNull();
  });
  it("retries from the original question and excludes interrupted code from previews", () => {
    const messages = [{ role: "user", content: "Build a game" }, { role: "assistant", content: "```html\n<button>Partial game</button>", interrupted: true }];
    expect(withoutLastAnswer(messages)).toEqual([messages[0]]);
    expect(latestPreview(messages)).toBeNull();
  });
  it("rejects corrupted backups rather than losing the workspace", () => {
    localStorage.setItem("ai-mix-backup:owner:1.12", '{"tabs":[{"ai":"unknown"}]}');
    expect(readChatBackup("owner:1.12")).toBeNull();
  });
});