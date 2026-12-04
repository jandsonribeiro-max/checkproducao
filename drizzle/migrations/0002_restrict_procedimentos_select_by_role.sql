DROP POLICY IF EXISTS "Authenticated users can read procedimentos" ON public.procedimentos;

CREATE POLICY "Assigned staff roles can read procedimentos"
  ON public.procedimentos
  FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'tecnico')
    OR public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  );