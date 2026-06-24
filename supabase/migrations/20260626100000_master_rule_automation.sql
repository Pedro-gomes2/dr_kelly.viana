-- FASE 2: Master Rule Automation
-- Objetivo: Quando dados são editados, atualizar automaticamente agenda, histórico e auditoria
-- Data: 2026-06-26

-- ============================================================================
-- 1. Função auxiliar para criar/atualizar evento na agenda
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sync_event_from_process(
  _process_id uuid,
  _user_id uuid DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_process RECORD;
  v_old_event_id uuid;
BEGIN
  -- Buscar processo
  SELECT id, case_number, court, responsible_id, next_deadline, status
  INTO v_process
  FROM public.processes
  WHERE id = _process_id;

  IF v_process IS NULL THEN
    RETURN;
  END IF;

  -- Se há evento antigo vinculado, marcar como deletado
  UPDATE public.events
  SET is_deleted = true, deleted_at = now(), deleted_by = COALESCE(_user_id, auth.uid())
  WHERE related_process_id = _process_id
    AND is_deleted = false;

  -- Criar novo evento se processo tem responsible e está ativo
  IF v_process.responsible_id IS NOT NULL AND v_process.status IN ('ativo', 'pausado') THEN
    INSERT INTO public.events (
      title,
      description,
      start_date,
      due_date,
      created_by,
      created_for,
      event_type,
      related_process_id,
      status
    ) VALUES (
      'Processo: ' || COALESCE(v_process.case_number, 'S/N'),
      'Tribunal: ' || COALESCE(v_process.court, 'N/A'),
      now(),
      COALESCE(v_process.next_deadline, now() + interval '7 days'),
      COALESCE(_user_id, auth.uid()),
      v_process.responsible_id,
      'legal'::public.event_type,
      _process_id,
      'scheduled'::public.event_status
    );
  END IF;
END $$;

-- ============================================================================
-- 2. Função auxiliar para sincronizar tarefa com agenda
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sync_event_from_task(
  _task_id uuid,
  _user_id uuid DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_task RECORD;
BEGIN
  -- Buscar tarefa
  SELECT id, title, assigned_to, due_date, status, priority
  INTO v_task
  FROM public.tasks
  WHERE id = _task_id;

  IF v_task IS NULL THEN
    RETURN;
  END IF;

  -- Marcar eventos antigos como deletados
  UPDATE public.events
  SET is_deleted = true, deleted_at = now(), deleted_by = COALESCE(_user_id, auth.uid())
  WHERE related_task_id = _task_id
    AND is_deleted = false;

  -- Criar novo evento se tarefa está atribuída e não concluída
  IF v_task.assigned_to IS NOT NULL AND v_task.status != 'done' THEN
    INSERT INTO public.events (
      title,
      description,
      start_date,
      due_date,
      created_by,
      created_for,
      event_type,
      related_task_id,
      status
    ) VALUES (
      'Tarefa: ' || v_task.title,
      'Prioridade: ' || v_task.priority,
      now(),
      COALESCE(v_task.due_date, now() + interval '1 day'),
      COALESCE(_user_id, auth.uid()),
      v_task.assigned_to,
      'task'::public.event_type,
      _task_id,
      'scheduled'::public.event_status
    );
  END IF;
END $$;

-- ============================================================================
-- 3. Função para registrar mudança no histórico do cliente
-- ============================================================================

CREATE OR REPLACE FUNCTION public.log_client_history(
  _client_id uuid,
  _action text,
  _details jsonb,
  _user_id uuid DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user_email text;
BEGIN
  SELECT email INTO v_user_email FROM auth.users WHERE id = COALESCE(_user_id, auth.uid());

  INSERT INTO public.audit_log (
    actor_id,
    actor_email,
    table_name,
    record_id,
    action,
    after
  ) VALUES (
    COALESCE(_user_id, auth.uid()),
    v_user_email,
    'clients',
    _client_id::text,
    _action,
    _details
  );
END $$;

-- ============================================================================
-- 4. Trigger: Atualizar agenda quando processo muda
-- ============================================================================

CREATE OR REPLACE FUNCTION public.tg_sync_process_events()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Se responsible_id, next_deadline ou status mudou
  IF (OLD.responsible_id IS DISTINCT FROM NEW.responsible_id) OR
     (OLD.next_deadline IS DISTINCT FROM NEW.next_deadline) OR
     (OLD.status IS DISTINCT FROM NEW.status) THEN

    PERFORM public.sync_event_from_process(NEW.id, auth.uid());
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS tg_sync_process_events ON public.processes;
CREATE TRIGGER tg_sync_process_events
  AFTER UPDATE ON public.processes
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_sync_process_events();

-- ============================================================================
-- 5. Trigger: Atualizar agenda quando tarefa muda
-- ============================================================================

CREATE OR REPLACE FUNCTION public.tg_sync_task_events()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Se assigned_to, due_date ou status mudou
  IF (OLD.assigned_to IS DISTINCT FROM NEW.assigned_to) OR
     (OLD.due_date IS DISTINCT FROM NEW.due_date) OR
     (OLD.status IS DISTINCT FROM NEW.status) THEN

    PERFORM public.sync_event_from_task(NEW.id, auth.uid());
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS tg_sync_task_events ON public.tasks;
CREATE TRIGGER tg_sync_task_events
  AFTER UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_sync_task_events();

-- ============================================================================
-- 6. Trigger: Registrar mudanças de cliente no histórico
-- ============================================================================

CREATE OR REPLACE FUNCTION public.tg_log_client_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_changes text[];
BEGIN
  -- Detectar quais campos mudaram
  v_changes := ARRAY[]::text[];

  IF OLD.full_name IS DISTINCT FROM NEW.full_name THEN
    v_changes := array_append(v_changes, 'Nome: ' || COALESCE(OLD.full_name, 'N/A') || ' → ' || COALESCE(NEW.full_name, 'N/A'));
  END IF;

  IF OLD.cpf IS DISTINCT FROM NEW.cpf THEN
    v_changes := array_append(v_changes, 'CPF atualizado');
  END IF;

  IF OLD.phone IS DISTINCT FROM NEW.phone THEN
    v_changes := array_append(v_changes, 'Telefone: ' || COALESCE(OLD.phone, 'N/A') || ' → ' || COALESCE(NEW.phone, 'N/A'));
  END IF;

  IF OLD.email IS DISTINCT FROM NEW.email THEN
    v_changes := array_append(v_changes, 'Email: ' || COALESCE(OLD.email, 'N/A') || ' → ' || COALESCE(NEW.email, 'N/A'));
  END IF;

  IF OLD.address IS DISTINCT FROM NEW.address THEN
    v_changes := array_append(v_changes, 'Endereço atualizado');
  END IF;

  IF OLD.notes IS DISTINCT FROM NEW.notes THEN
    v_changes := array_append(v_changes, 'Observações atualizado');
  END IF;

  -- Se houve mudanças, registrar
  IF array_length(v_changes, 1) > 0 THEN
    PERFORM public.log_client_history(
      NEW.id,
      'UPDATE',
      jsonb_build_object(
        'changes', v_changes,
        'before', to_jsonb(OLD),
        'after', to_jsonb(NEW)
      ),
      auth.uid()
    );
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS tg_log_client_changes ON public.clients;
CREATE TRIGGER tg_log_client_changes
  AFTER UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_log_client_changes();

-- ============================================================================
-- 7. Trigger: Registrar mudanças de processo no histórico do cliente
-- ============================================================================

CREATE OR REPLACE FUNCTION public.tg_log_process_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_changes text[];
  v_client_id uuid;
BEGIN
  v_changes := ARRAY[]::text[];

  IF OLD.status IS DISTINCT FROM NEW.status THEN
    v_changes := array_append(v_changes, 'Status: ' || COALESCE(OLD.status, 'N/A') || ' → ' || NEW.status);
  END IF;

  IF OLD.responsible_id IS DISTINCT FROM NEW.responsible_id THEN
    v_changes := array_append(v_changes, 'Responsável atualizado');
  END IF;

  IF OLD.court IS DISTINCT FROM NEW.court THEN
    v_changes := array_append(v_changes, 'Tribunal: ' || COALESCE(OLD.court, 'N/A') || ' → ' || COALESCE(NEW.court, 'N/A'));
  END IF;

  IF OLD.case_number IS DISTINCT FROM NEW.case_number THEN
    v_changes := array_append(v_changes, 'Número: ' || COALESCE(OLD.case_number, 'N/A') || ' → ' || COALESCE(NEW.case_number, 'N/A'));
  END IF;

  IF OLD.next_deadline IS DISTINCT FROM NEW.next_deadline THEN
    v_changes := array_append(v_changes, 'Próximo prazo: ' || COALESCE(OLD.next_deadline::text, 'N/A') || ' → ' || COALESCE(NEW.next_deadline::text, 'N/A'));
  END IF;

  -- Se houve mudanças, registrar no histórico do cliente
  IF array_length(v_changes, 1) > 0 THEN
    v_client_id := NEW.client_id;
    PERFORM public.log_client_history(
      v_client_id,
      'PROCESS_UPDATE',
      jsonb_build_object(
        'process_id', NEW.id,
        'case_number', NEW.case_number,
        'changes', v_changes
      ),
      auth.uid()
    );
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS tg_log_process_changes ON public.processes;
CREATE TRIGGER tg_log_process_changes
  AFTER UPDATE ON public.processes
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_log_process_changes();

-- ============================================================================
-- 8. Trigger: Registrar mudanças de tarefa no histórico do cliente
-- ============================================================================

CREATE OR REPLACE FUNCTION public.tg_log_task_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_changes text[];
  v_client_id uuid;
BEGIN
  v_changes := ARRAY[]::text[];

  IF OLD.status IS DISTINCT FROM NEW.status THEN
    v_changes := array_append(v_changes, 'Status: ' || COALESCE(OLD.status, 'N/A') || ' → ' || NEW.status);
  END IF;

  IF OLD.assigned_to IS DISTINCT FROM NEW.assigned_to THEN
    v_changes := array_append(v_changes, 'Atribuído a: mudado');
  END IF;

  IF OLD.priority IS DISTINCT FROM NEW.priority THEN
    v_changes := array_append(v_changes, 'Prioridade: ' || COALESCE(OLD.priority, 'N/A') || ' → ' || NEW.priority);
  END IF;

  IF OLD.due_date IS DISTINCT FROM NEW.due_date THEN
    v_changes := array_append(v_changes, 'Prazo: ' || COALESCE(OLD.due_date::text, 'N/A') || ' → ' || COALESCE(NEW.due_date::text, 'N/A'));
  END IF;

  -- Se houve mudanças e tarefa tem cliente vinculado
  IF array_length(v_changes, 1) > 0 AND NEW.client_id IS NOT NULL THEN
    PERFORM public.log_client_history(
      NEW.client_id,
      'TASK_UPDATE',
      jsonb_build_object(
        'task_id', NEW.id,
        'title', NEW.title,
        'changes', v_changes
      ),
      auth.uid()
    );
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS tg_log_task_changes ON public.tasks;
CREATE TRIGGER tg_log_task_changes
  AFTER UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_log_task_changes();

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON FUNCTION public.sync_event_from_process IS
  'Sincroniza evento na agenda quando processo é atualizado (responsável, deadline ou status)';

COMMENT ON FUNCTION public.sync_event_from_task IS
  'Sincroniza evento na agenda quando tarefa é atualizada (atribuído, deadline ou status)';

COMMENT ON FUNCTION public.log_client_history IS
  'Registra mudanças no histórico do cliente para auditoria e rastreabilidade';
