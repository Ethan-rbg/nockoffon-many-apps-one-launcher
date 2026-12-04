CREATE TABLE public.archives (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, kind text NOT NULL CHECK (kind IN ('chat', 'project')), title text NOT NULL, payload jsonb NOT NULL, project_id uuid, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (user_id, project_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.archives TO authenticated;
GRANT ALL ON public.archives TO service_role;
ALTER TABLE public.archives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage their archives" ON public.archives FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX archives_owner_created ON public.archives (user_id, created_at DESC);