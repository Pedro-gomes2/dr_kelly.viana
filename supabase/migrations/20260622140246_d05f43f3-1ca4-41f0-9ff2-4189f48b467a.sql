
-- Tighten alerts RLS
DROP POLICY IF EXISTS "alerts_authenticated_all" ON public.alerts;

CREATE POLICY "alerts_read_authenticated"
  ON public.alerts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "alerts_update_own_read"
  ON public.alerts FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Revoke direct execute on escalation function (cron runs as superuser)
REVOKE EXECUTE ON FUNCTION public.escalate_overdue_tasks() FROM PUBLIC, authenticated, anon;
