import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { publishSchema, previewIdSchema } from "@/lib/publish-schema";

export const publishPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => publishSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("published_previews")
      .insert({ user_id: context.userId, title: data.title, html: data.html })
      .select("id").single();
    if (error || !row) return { id: null, error: "Couldn't publish this preview. Try again." };
    return { id: row.id, error: null };
  });

/** Every page this account published, newest first, without the page body. */
export const listMyPreviews = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("published_previews")
      .select("id, title, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return { rows: [], error: "Couldn't load your published apps. Try again." };
    return { rows: data ?? [], error: null };
  });

/** Take one page down; the owner check is in the row-level policy too. */
export const deleteMyPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => previewIdSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("published_previews")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) return { error: "Couldn't remove that page. Try again." };
    return { error: null };
  });

export const getPublishedPreview = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => previewIdSchema.parse(input))
  .handler(async ({ data }) => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const url = process.env["SUPABASE_URL"];
    if (!key || !url) throw new Error("Preview service unavailable");
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    });
    const { data: row, error } = await client.from("published_previews").select("id, title, html").eq("id", data.id).maybeSingle();
    if (error) throw new Error("Couldn't load this published preview");
    return row;
  });