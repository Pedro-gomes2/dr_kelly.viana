
-- ENUMs
CREATE TYPE public.process_status AS ENUM ('ativo','suspenso','arquivado','sentenciado','recurso');
CREATE TYPE public.event_type AS ENUM ('audiencia','prazo','reuniao','bloco','atendimento','outro');
CREATE TYPE public.event_status AS ENUM ('agendado','realizado','cancelado','remarcado');
CREATE TYPE public.task_status AS ENUM ('todo','doing','done','blocked');
CREATE TYPE public.task_priority AS ENUM ('baixa','media','alta','critica');

-- PROCESSES
CREATE TABLE public.processes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  cnj_number text,
  internal_number text,
  area text,
  court text,
  jurisdiction text,
  adverse_party text,
  case_value numeric,
  status public.process_status NOT NULL DEFAULT 'ativo',
  distribution_date date,
  notes text,
  responsible_id uuid,
  created_by uuid,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.processes TO authenticated;
GRANT ALL ON public.processes TO service_role;
ALTER TABLE public.processes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read processes" ON public.processes FOR SELECT TO authenticated USING (is_deleted = false);
CREATE POLICY "auth insert processes" ON public.processes FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "auth update processes" ON public.processes FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE TRIGGER processes_updated_at BEFORE UPDATE ON public.processes FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- EVENTS (agenda)
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  type public.event_type NOT NULL DEFAULT 'reuniao',
  status public.event_status NOT NULL DEFAULT 'agendado',
  priority public.task_priority NOT NULL DEFAULT 'media',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  all_day boolean NOT NULL DEFAULT false,
  location text,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  process_id uuid REFERENCES public.processes(id) ON DELETE SET NULL,
  owner_id uuid,
  created_by uuid,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read events" ON public.events FOR SELECT TO authenticated USING (is_deleted = false);
CREATE POLICY "auth insert events" ON public.events FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "auth update events" ON public.events FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE TRIGGER events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE INDEX events_starts_at_idx ON public.events(starts_at);
CREATE INDEX events_owner_idx ON public.events(owner_id);

-- TASKS
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  status public.task_status NOT NULL DEFAULT 'todo',
  priority public.task_priority NOT NULL DEFAULT 'media',
  due_at timestamptz,
  sla_hours integer,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  process_id uuid REFERENCES public.processes(id) ON DELETE SET NULL,
  assigned_to uuid,
  created_by uuid,
  completed_at timestamptz,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read tasks" ON public.tasks FOR SELECT TO authenticated USING (is_deleted = false);
CREATE POLICY "auth insert tasks" ON public.tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "auth update tasks" ON public.tasks FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE TRIGGER tasks_updated_at BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE INDEX tasks_due_idx ON public.tasks(due_at);
CREATE INDEX tasks_assigned_idx ON public.tasks(assigned_to);
