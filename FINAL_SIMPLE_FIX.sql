-- Remove política existente
DROP POLICY IF EXISTS "admins_read_audit_trail" ON public.audit_trail;

-- Recria corretamente
CREATE POLICY "admins_read_audit_trail" ON public.audit_trail
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- Verifica
SELECT 'Done!' as status;
