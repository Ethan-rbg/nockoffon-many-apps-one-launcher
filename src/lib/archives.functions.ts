import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { archiveChatSchema, archiveIdSchema } from "./archive-schema";

export const archiveChat = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => archiveChatSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("archives").insert({ user_id: context.userId, kind: "chat", title: data.title, payload: { ai: data.ai, messages: data.messages } });
    if (error) throw new Error("Couldn't archive this chat. Try again.");
    return { saved: true };
  });

export const listArchives = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.from("archives").select("id, kind, title, created_at, project_id").eq("user_id", context.userId).order("created_at", { ascending: false });
  if (error) throw new Error("Couldn't load your archives.");
  return data ?? [];
});

export const getArchive = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => archiveIdSchema.parse(input)).handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("archives").select("id, kind, title, payload, project_id").eq("user_id", context.userId).eq("id", data.id).single();
    if (error) throw new Error("Couldn't restore this archive.");
    return row;
  });

export const removeArchive = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => archiveIdSchema.parse(input)).handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("archives").delete().eq("user_id", context.userId).eq("id", data.id);
    if (error) throw new Error("Couldn't restore this project. Try again.");
    return { restored: true };
  });

export const archiveProject = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => archiveIdSchema.parse(input)).handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("published_previews").select("id, title, html").eq("user_id", context.userId).eq("id", data.id).single();
    if (error) throw new Error("Couldn't find your project.");
    const { error: saveError } = await context.supabase.from("archives").upsert({ user_id: context.userId, kind: "project", project_id: row.id, title: row.title, payload: { html: row.html } }, { onConflict: "user_id,project_id" });
    if (saveError) throw new Error("Couldn't archive your project.");
    return { saved: true };
  });