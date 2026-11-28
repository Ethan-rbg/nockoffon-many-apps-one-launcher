CREATE POLICY "Owners can remove their own pages"
ON public.published_previews
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);