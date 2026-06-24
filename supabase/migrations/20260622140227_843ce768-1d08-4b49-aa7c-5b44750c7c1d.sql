
-- 1. Add escalation tracking to tasks
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS escalation_level integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_escalated_at timestamptz;

-- 2. Alert severity enum
DO $$ BEGIN
  CREATE TYPE public.alert_severity AS ENUM ('info','warning','critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.alert_kind AS ENUM ('task_overdue','task_escalated','task_reopened','sla_breach','financial','manual');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. Alerts table for Painel
CREATE TABLE IF NOT EXISTS public.alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind public.alert_kind NOT NULL,
  severity public.alert_severity NOT NULL DEFAULT 'warning',
  title text NOT NULL,
  message text,
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE,
  process_id uuid REFERENCES public.processes(id) ON DELETE CASCADE,
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  target_user_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.alerts TO authenticated;
GRANT ALL ON public.alerts TO service_role;

ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "alerts_authenticated_all"
  ON public.alerts FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS alerts_created_at_idx ON public.alerts (created_at DESC);
CREATE INDEX IF NOT EXISTS alerts_unread_idx ON public.alerts (is_read, created_at DESC);

-- 4. Escalation engine function
CREATE OR REPLACE FUNCTION public.escalate_overdue_tasks()
RETURNS TABLE(escalated integer, reopened integer, alerts_created integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task record;
  v_new_priority public.task_priority;
  v_escalated integer := 0;
  v_reopened integer := 0;
  v_alerts integer := 0;
BEGIN
  -- Reopen tasks marked done but with no completed_at (defensive)
  FOR v_task IN
    SELECT * FROM public.tasks
    WHERE status = 'done' AND completed_at IS NULL AND is_deleted = false
  LOOP
    UPDATE public.tasks SET status = 'doing' WHERE id = v_task.id;
    INSERT INTO public.alerts (kind, severity, title, message, task_id, client_id, target_user_id)
    VALUES ('task_reopened','warning',
            'Tarefa reaberta: ' || v_task.title,
            'A tarefa estava marcada como concluída sem registro de conclusão.',
            v_task.id, v_task.client_id, v_task.assigned_to);
    v_reopened := v_reopened + 1;
    v_alerts := v_alerts + 1;
  END LOOP;

  -- Escalate overdue tasks (once per hour max)
  FOR v_task IN
    SELECT * FROM public.tasks
    WHERE status <> 'done'
      AND is_deleted = false
      AND due_at IS NOT NULL
      AND due_at < now()
      AND (last_escalated_at IS NULL OR last_escalated_at < now() - interval '1 hour')
  LOOP
    v_new_priority := CASE v_task.priority
      WHEN 'baixa'   THEN 'media'::public.task_priority
      WHEN 'media'   THEN 'alta'::public.task_priority
      WHEN 'alta'    THEN 'critica'::public.task_priority
      ELSE 'critica'::public.task_priority
    END;

    UPDATE public.tasks
       SET priority = v_new_priority,
           escalation_level = escalation_level + 1,
           last_escalated_at = now()
     WHERE id = v_task.id;

    INSERT INTO public.alerts (kind, severity, title, message, task_id, client_id, target_user_id)
    VALUES (
      'task_escalated',
      CASE WHEN v_new_priority = 'critica' THEN 'critical'::public.alert_severity ELSE 'warning'::public.alert_severity END,
      'SLA estourado: ' || v_task.title,
      'Vencida em ' || to_char(v_task.due_at, 'DD/MM HH24:MI')
        || ' · prioridade ' || v_task.priority::text || ' → ' || v_new_priority::text
        || ' · nível ' || (v_task.escalation_level + 1)::text,
      v_task.id, v_task.client_id, v_task.assigned_to
    );
    v_escalated := v_escalated + 1;
    v_alerts := v_alerts + 1;
  END LOOP;

  RETURN QUERY SELECT v_escalated, v_reopened, v_alerts;
END;
$$;

GRANT EXECUTE ON FUNCTION public.escalate_overdue_tasks() TO authenticated, service_role;

-- 5. Schedule via pg_cron (every 15 min)
CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$ BEGIN
  PERFORM cron.unschedule('escalate-overdue-tasks');
EXCEPTION WHEN OTHERS THEN NULL; END $$;

SELECT cron.schedule(
  'escalate-overdue-tasks',
  '*/15 * * * *',
  $cron$ SELECT public.escalate_overdue_tasks(); $cron$
);

-- update_at trigger for alerts not needed (no updated_at)
