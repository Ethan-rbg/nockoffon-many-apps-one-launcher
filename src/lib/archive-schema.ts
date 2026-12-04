import { z } from "zod";

export const messageSchema = z.object({
  role: z.enum(["user", "assistant"]), content: z.string(),
  sources: z.array(z.object({ title: z.string(), url: z.string() })).optional(),
  images: z.array(z.string()).optional(), files: z.array(z.string()).optional(), docs: z.string().optional(),
  interrupted: z.boolean().optional(),
});
export const conversationSchema = z.object({ ai: z.enum(["chatgpt", "gemini", "alexa", "base1", "copilot", "lovable", "bubble"]), messages: z.array(messageSchema) });
export const archiveChatSchema = conversationSchema.extend({ title: z.string().trim().min(1).max(120) });
export const archiveIdSchema = z.object({ id: z.uuid() });