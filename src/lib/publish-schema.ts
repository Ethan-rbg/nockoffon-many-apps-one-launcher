import { z } from "zod";

export const publishSchema = z.object({
  title: z.string().trim().min(1).max(100),
  html: z.string().min(1).max(1_000_000),
});

export const previewIdSchema = z.object({ id: z.uuid() });