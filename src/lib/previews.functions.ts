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