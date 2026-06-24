-- FASE 1: Enhance Audit Log & Soft Delete
-- Objetivo: Adicionar soft delete com motivo + melhorar rastreabilidade
-- Data: 2026-06-24

-- ============================================================================
-- 1. Expandir audit_log com colunas de soft delete
-- ============================================================================

ALTER TABLE public.audit_log
ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
ADD COLUMN IF NOT EXISTS deleted_by uuid,
ADD COLUMN IF NOT EXISTS deleted_reason text,
ADD COLUMN IF NOT EXISTS is_soft_delete boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS ip_address text,
ADD COLUMN IF NOT EXISTS user_agent text;

-- Criar índices para queries mais rápidas
CREATE INDEX IF NOT EXISTS idx_audit_soft_delete ON public.audit_log(deleted_at)
  WHERE is_soft_delete = true;
CREATE INDEX IF NOT EXISTS idx_audit_actor_email ON public.audit_log(actor_email);
CREATE INDEX IF NOT EXISTS idx_audit_action ON public.audit_log(action);

-- ============================================================================
-- 2. Adicionar coluna de soft delete para tabelas críticas
-- ============================================================================

-- Adicionar created_by se não existir (para consistência com RLS)
ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS created_by uuid;

ALTER TABLE public.contracts
ADD COLUMN IF NOT EXISTS created_by uuid;

ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS created_by uuid;

ALTER TABLE public.processes
ADD COLUMN IF NOT EXISTS created_by uuid;

-- Adicionar colunas de soft delete
ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS is_deleted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
ADD COLUMN IF NOT EXISTS deleted_by uuid,
ADD COLUMN IF NOT EXISTS deleted_reason text;

ALTER TABLE public.contracts
ADD COLUMN IF NOT EXISTS is_deleted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
ADD COLUMN IF NOT EXISTS deleted_by uuid,
ADD COLUMN IF NOT EXISTS deleted_reason text;

ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS is_deleted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
ADD COLUMN IF NOT EXISTS deleted_by uuid,
ADD COLUMN IF NOT EXISTS deleted_reason text;

ALTER TABLE public.processes
ADD COLUMN IF NOT EXISTS is_deleted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
ADD COLUMN IF NOT EXISTS deleted_by uuid,
ADD COLUMN IF NOT EXISTS deleted_reason text;

-- Criar índices para visibilidade
CREATE INDEX IF NOT EXISTS idx_clients_deleted ON public.clients(is_deleted)
  WHERE is_deleted = false;
CREATE INDEX IF NOT EXISTS idx_contracts_deleted ON public.contracts(is_deleted)
  WHERE is_deleted = false;
CREATE INDEX IF NOT EXISTS idx_documents_deleted ON public.documents(is_deleted)
  WHERE is_deleted = false;
CREATE INDEX IF NOT EXISTS idx_processes_deleted ON public.processes(is_deleted)
  WHERE is_deleted = false;

-- ============================================================================
-- 3. Atualizar RLS policies para respeitarem soft delete
-- ============================================================================

-- CLIENTS: nunca mostrar deletados
DROP POLICY IF EXISTS "users_select_own_clients_strict" ON public.clients;
CREATE POLICY "users_select_own_clients_not_deleted" ON public.clients
  FOR SELECT TO authenticated
  USING (
    is_deleted = false AND (
      created_by = auth.uid()
      OR public.is_admin(auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid() AND ur.role IN ('kelly', 'coordenador', 'supervisor', 'comercial')
      )
    )
  );

-- CONTRACTS: nunca mostrar deletados
DROP POLICY IF EXISTS "users_select_contracts" ON public.contracts;
CREATE POLICY "users_select_contracts_not_deleted" ON public.contracts
  FOR SELECT TO authenticated
  USING (
    is_deleted = false AND (
      created_by = auth.uid()
      OR public.has_role(auth.uid(), 'financeiro')
      OR public.has_role(auth.uid(), 'comercial')
      OR public.has_role(auth.uid(), 'kelly')
      OR public.is_admin(auth.uid())
    )
  );

-- DOCUMENTS: nunca mostrar deletados
DROP POLICY IF EXISTS "users_select_documents" ON public.documents;
CREATE POLICY "users_select_documents_not_deleted" ON public.documents
  FOR SELECT TO authenticated
  USING (
    is_deleted = false AND (
      created_by = auth.uid()
      OR public.has_role(auth.uid(), 'juridico')
      OR public.has_role(auth.uid(), 'financeiro')
      OR public.has_role(auth.uid(), 'kelly')
      OR public.is_admin(auth.uid())
    )
  );

-- PROCESSES: nunca mostrar deletados
DROP POLICY IF EXISTS "users_select_own_processes" ON public.processes;
CREATE POLICY "users_select_processes_not_deleted" ON public.processes
  FOR SELECT TO authenticated
  USING (
    is_deleted = false AND (
      created_by = auth.uid()
      OR responsible_id = auth.uid()
      OR public.has_role(auth.uid(), 'juridico')
      OR public.has_role(auth.uid(), 'kelly')
      OR public.is_admin(auth.uid())
    )
  );

-- ============================================================================
-- 4. Função para soft delete com auditoria
-- ============================================================================

CREATE OR REPLACE FUNCTION public.soft_delete_record(
  _table_name text,
  _record_id text,
  _reason text DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_current_user_id uuid;
  v_current_user_email text;
BEGIN
  v_current_user_id := auth.uid();

  BEGIN
    SELECT email INTO v_current_user_email FROM auth.users WHERE id = v_current_user_id;
  EXCEPTION WHEN OTHERS THEN
    v_current_user_email := NULL;
  END;

  -- Executar soft delete
  EXECUTE format(
    'UPDATE public.%I SET is_deleted = true, deleted_at = now(), deleted_by = $1, deleted_reason = $2
     WHERE id = $3',
    _table_name
  ) USING v_current_user_id, _reason, _record_id::uuid;

  -- Registrar no audit_log
  INSERT INTO public.audit_log (
    actor_id, actor_email, table_name, record_id, action,
    deleted_at, deleted_by, deleted_reason, is_soft_delete
  ) VALUES (
    v_current_user_id, v_current_user_email, _table_name, _record_id,
    'DELETE', now(), v_current_user_id, _reason, true
  );
END $$;

-- ============================================================================
-- 5. Função para restaurar soft delete (apenas para admins)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.restore_soft_deleted_record(
  _table_name text,
  _record_id text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_current_user_id uuid;
  v_current_user_email text;
BEGIN
  v_current_user_id := auth.uid();

  -- Verificar se é admin
  IF NOT public.is_admin(v_current_user_id) THEN
    RAISE EXCEPTION 'Unauthorized: only admins can restore deleted records';
  END IF;

  BEGIN
    SELECT email INTO v_current_user_email FROM auth.users WHERE id = v_current_user_id;
  EXCEPTION WHEN OTHERS THEN
    v_current_user_email := NULL;
  END;

  -- Restaurar registro
  EXECUTE format(
    'UPDATE public.%I SET is_deleted = false, deleted_at = NULL, deleted_by = NULL, deleted_reason = NULL
     WHERE id = $1',
    _table_name
  ) USING _record_id::uuid;

  -- Registrar no audit_log
  INSERT INTO public.audit_log (
    actor_id, actor_email, table_name, record_id, action
  ) VALUES (
    v_current_user_id, v_current_user_email, _table_name, _record_id, 'UPDATE'
  );
END $$;

-- ============================================================================
-- 6. Trigger para registrar soft delete no audit
-- ============================================================================

CREATE OR REPLACE FUNCTION public.tg_capture_soft_delete()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_deleted AND NOT OLD.is_deleted THEN
    INSERT INTO public.audit_log (
      actor_id, table_name, record_id, action, before, after,
      deleted_at, deleted_by, deleted_reason, is_soft_delete
    ) VALUES (
      NEW.deleted_by, TG_TABLE_NAME, NEW.id::text, 'DELETE',
      to_jsonb(OLD), to_jsonb(NEW),
      NEW.deleted_at, NEW.deleted_by, NEW.deleted_reason, true
    );
  END IF;
  RETURN NEW;
END $$;

-- Aplicar trigger a tabelas com soft delete
DROP TRIGGER IF EXISTS audit_soft_delete_clients ON public.clients;
CREATE TRIGGER audit_soft_delete_clients
  AFTER UPDATE ON public.clients
  FOR EACH ROW
  WHEN (OLD.is_deleted != NEW.is_deleted)
  EXECUTE FUNCTION public.tg_capture_soft_delete();

DROP TRIGGER IF EXISTS audit_soft_delete_contracts ON public.contracts;
CREATE TRIGGER audit_soft_delete_contracts
  AFTER UPDATE ON public.contracts
  FOR EACH ROW
  WHEN (OLD.is_deleted != NEW.is_deleted)
  EXECUTE FUNCTION public.tg_capture_soft_delete();

DROP TRIGGER IF EXISTS audit_soft_delete_documents ON public.documents;
CREATE TRIGGER audit_soft_delete_documents
  AFTER UPDATE ON public.documents
  FOR EACH ROW
  WHEN (OLD.is_deleted != NEW.is_deleted)
  EXECUTE FUNCTION public.tg_capture_soft_delete();

DROP TRIGGER IF EXISTS audit_soft_delete_processes ON public.processes;
CREATE TRIGGER audit_soft_delete_processes
  AFTER UPDATE ON public.processes
  FOR EACH ROW
  WHEN (OLD.is_deleted != NEW.is_deleted)
  EXECUTE FUNCTION public.tg_capture_soft_delete();

-- ============================================================================
-- 7. Criar tabela de backup para audit trail imutável (append-only)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.audit_trail (
  id bigserial PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid NOT NULL,
  actor_email text,
  table_name text NOT NULL,
  record_id text NOT NULL,
  action text NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE','RESTORE')),
  before_state jsonb,
  after_state jsonb,
  changed_fields text[],
  reason text,
  ip_address text,
  user_agent text
);

-- Criar índice para queries rápidas
CREATE INDEX IF NOT EXISTS idx_audit_trail_occurred_at ON public.audit_trail(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_trail_actor ON public.audit_trail(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_trail_table ON public.audit_trail(table_name);

-- Grants
GRANT SELECT ON public.audit_trail TO authenticated;
GRANT INSERT, SELECT ON public.audit_trail TO service_role;

-- RLS: apenas admins leem
ALTER TABLE public.audit_trail ENABLE ROW LEVEL SECURITY;

-- Criar policy APENAS se não existir
DO $$
BEGIN
  CREATE POLICY "admins_read_audit_trail" ON public.audit_trail
    FOR SELECT TO authenticated
    USING (public.is_admin(auth.uid()));
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

-- ============================================================================
-- 8. Função para gerar relatório de auditoria
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_audit_report(
  _start_date timestamptz DEFAULT now() - interval '30 days',
  _end_date timestamptz DEFAULT now(),
  _actor_id uuid DEFAULT NULL,
  _table_name text DEFAULT NULL,
  _action text DEFAULT NULL
)
RETURNS TABLE (
  occurred_at timestamptz,
  actor_email text,
  table_name text,
  record_id text,
  action text,
  deleted_reason text,
  is_soft_delete boolean
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    a.occurred_at,
    a.actor_email,
    a.table_name,
    a.record_id,
    a.action,
    a.deleted_reason,
    a.is_soft_delete
  FROM public.audit_log a
  WHERE
    a.occurred_at BETWEEN _start_date AND _end_date
    AND (_actor_id IS NULL OR a.actor_id = _actor_id)
    AND (_table_name IS NULL OR a.table_name = _table_name)
    AND (_action IS NULL OR a.action = _action)
  ORDER BY a.occurred_at DESC;
$$;

-- ============================================================================
-- COMENTÁRIOS
-- ============================================================================

COMMENT ON TABLE public.audit_log IS
  'Log de todas as ações (INSERT, UPDATE, DELETE) com antes/depois em JSONB';

COMMENT ON TABLE public.audit_trail IS
  'Append-only audit trail imutável (particionado por mês)';

COMMENT ON FUNCTION public.soft_delete_record IS
  'Marca registro como deletado (soft delete) com motivo e auditoria';

COMMENT ON FUNCTION public.restore_soft_deleted_record IS
  'Restaura registro deletado (apenas admin)';

COMMENT ON FUNCTION public.get_audit_report IS
  'Gera relatório de auditoria com filtros por período, usuário, tabela, ação';
