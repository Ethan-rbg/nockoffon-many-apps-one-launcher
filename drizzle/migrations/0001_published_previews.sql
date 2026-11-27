CREATE TABLE public.published_previews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 100),
 html text NOT NULL CHECK (char_length(html) BETWEEN 1 AND 1000000),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id, title, html) ON public.published_previews TO anon;
GRANT SELECT, INSERT ON public.published_previews TO authenticated;
GRANT ALL ON public.published_previews TO service_role;
ALTER TABLE public.published_previews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published pages are public" ON public.published_previews FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users publish as themselves" ON public.published_previews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);