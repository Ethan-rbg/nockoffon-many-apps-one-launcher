import { z } from "zod";
import { conversationSchema } from "./archive-schema";

const workspaceSchema = z.object({ tabs: z.array(conversationSchema.extend({ key: z.number().int() })), active: z.number().int(), updatedAt: z.number() });
export function readChatBackup(key: string) {
  try {
    const raw = localStorage.getItem(`ai-mix-backup:${key}`);
    return raw ? workspaceSchema.parse(JSON.parse(raw)) : null;
  } catch { return null; }
}
export function saveChatBackup(key: string, tabs: z.infer<typeof workspaceSchema>["tabs"], active: number) {
  try { localStorage.setItem(`ai-mix-backup:${key}`, JSON.stringify({ tabs, active, updatedAt: Date.now() })); } catch { /* Cloud saving remains available. */ }
}