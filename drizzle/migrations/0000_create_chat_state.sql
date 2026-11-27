CREATE TABLE public.chat_state (
  user_id uuid PRIMARY KEY,
  tabs jsonb NOT NULL DEFAULT '[]'::jsonb,
  active integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_state TO authenticated;
GRANT ALL ON public.chat_state TO service_role;
ALTER TABLE public.chat_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own select" ON public.chat_state FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own insert" ON public.chat_state FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own update" ON public.chat_state FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own delete" ON public.chat_state FOR DELETE TO authenticated USING (auth.uid() = user_id);