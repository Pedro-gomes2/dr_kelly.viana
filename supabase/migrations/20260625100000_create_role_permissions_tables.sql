-- FASE 2: Role Permissions Management System
-- Objetivo: Implementar RBAC granular com permissões por tabela e coluna
-- Data: 2026-06-25

-- ============================================================================
-- 1. ENUMS para permissões
-- ============================================================================

CREATE TYPE public.permission_action AS ENUM (
  'select',
  'insert',
  'update',
  'delete'
);

CREATE TYPE public.permission_scope AS ENUM (
  'table',      -- acesso à tabela inteira
  'column',     -- restrição por coluna
  'row',        -- restrição por linha (soft delete)
  'data'        -- restrição de valores (mascaramento)
);

-- ============================================================================
-- 2. Tabela de Role Permissions (define quem pode fazer o quê)
-- ============================================================================

CREATE TABLE public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.app_role NOT NULL,
  table_name text NOT NULL,
  scope public.permission_scope NOT NULL DEFAULT 'table',
  action public.permission_action NOT NULL,

  -- Para scope='column': lista de colunas permitidas
  allowed_columns text[],

  -- Para scope='row': condição SQL que filtra linhas
  -- Ex: "status != 'arquivado'" ou "responsible_id = current_user_id"
  row_condition text,

  -- Para scope='data': regras sobre dados visualizados
  -- Ex: {"maskFinancial": true, "hideValues": true}
  data_rules jsonb,

  description text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),

  UNIQUE(role, table_name, scope, action)
);

CREATE INDEX idx_role_permissions_role ON public.role_permissions(role);
CREATE INDEX idx_role_permissions_table ON public.role_permissions(table_name);
CREATE INDEX idx_role_permissions_action ON public.role_permissions(action);
CREATE INDEX idx_role_permissions_active ON public.role_permissions(is_active) WHERE is_active = true;

GRANT SELECT ON public.role_permissions TO authenticated;
GRANT ALL ON public.role_permissions TO service_role;

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

-- Apenas admins veem e editam
CREATE POLICY "admins_manage_permissions" ON public.role_permissions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ============================================================================
-- 3. Tabela de Access Audit Log (rastreia acesso a dados sensíveis)
-- ============================================================================

CREATE TABLE public.access_audit_log (
  id bigserial PRIMARY KEY,
  accessed_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text,
  table_name text NOT NULL,
  action public.permission_action NOT NULL,
  record_ids text[],  -- IDs dos registros consultados
  query_params jsonb, -- filtros aplicados na query
  result_count integer,
  ip_address text,
  user_agent text,
  is_sensitive_data boolean DEFAULT false
);

CREATE INDEX idx_access_audit_user ON public.access_audit_log(user_id);
CREATE INDEX idx_access_audit_table ON public.access_audit_log(table_name);
CREATE INDEX idx_access_audit_accessed_at ON public.access_audit_log(accessed_at DESC);
CREATE INDEX idx_access_audit_sensitive ON public.access_audit_log(is_sensitive_data) WHERE is_sensitive_data = true;

GRANT SELECT ON public.access_audit_log TO authenticated;
GRANT ALL ON public.access_audit_log TO service_role;

ALTER TABLE public.access_audit_log ENABLE ROW LEVEL SECURITY;

-- Apenas admins veem
CREATE POLICY "admins_read_access_log" ON public.access_audit_log
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 4. Tabela de User Sessions (rastreamento de login/logout)
-- ============================================================================

CREATE TABLE public.user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text,
  session_token text UNIQUE,
  ip_address text,
  user_agent text,
  device_type text, -- 'desktop', 'mobile', 'tablet'
  browser text,
  os text,
  login_at timestamptz DEFAULT now(),
  logout_at timestamptz,
  last_activity_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true
);

CREATE INDEX idx_sessions_user ON public.user_sessions(user_id);
CREATE INDEX idx_sessions_active ON public.user_sessions(is_active) WHERE is_active = true;
CREATE INDEX idx_sessions_login_at ON public.user_sessions(login_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.user_sessions TO authenticated;
GRANT ALL ON public.user_sessions TO service_role;

ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- Usuários veem suas próprias sessões
CREATE POLICY "users_view_own_sessions" ON public.user_sessions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- ============================================================================
-- 5. Inserir permissões padrão por role
-- ============================================================================

INSERT INTO public.role_permissions (
  role, table_name, scope, action, allowed_columns, description
) VALUES
  -- KELLY: acesso total
  ('kelly', 'clients', 'table', 'select', NULL, 'Kelly vê todos os clientes'),
  ('kelly', 'clients', 'table', 'insert', NULL, 'Kelly cria clientes'),
  ('kelly', 'clients', 'table', 'update', NULL, 'Kelly edita clientes'),
  ('kelly', 'clients', 'table', 'delete', NULL, 'Kelly deleta clientes (soft)'),

  ('kelly', 'contracts', 'table', 'select', NULL, 'Kelly vê todos os contratos'),
  ('kelly', 'contracts', 'table', 'insert', NULL, 'Kelly cria contratos'),
  ('kelly', 'contracts', 'table', 'update', NULL, 'Kelly edita contratos'),
  ('kelly', 'contracts', 'table', 'delete', NULL, 'Kelly deleta contratos'),

  ('kelly', 'processes', 'table', 'select', NULL, 'Kelly vê todos os processos'),
  ('kelly', 'processes', 'table', 'insert', NULL, 'Kelly cria processos'),
  ('kelly', 'processes', 'table', 'update', NULL, 'Kelly edita processos'),
  ('kelly', 'processes', 'table', 'delete', NULL, 'Kelly deleta processos'),

  ('kelly', 'installments', 'table', 'select', NULL, 'Kelly vê todas as parcelas'),
  ('kelly', 'installments', 'table', 'insert', NULL, 'Kelly cria parcelas'),
  ('kelly', 'installments', 'table', 'update', NULL, 'Kelly edita parcelas'),
  ('kelly', 'installments', 'table', 'delete', NULL, 'Kelly deleta parcelas'),

  -- COMERCIAL: vê leads, clientes, propostas (sem financeiro detalhado)
  ('comercial', 'clients', 'table', 'select', NULL, 'Comercial vê clientes'),
  ('comercial', 'clients', 'table', 'insert', NULL, 'Comercial cria clientes'),
  ('comercial', 'clients', 'table', 'update', NULL, 'Comercial edita clientes'),

  ('comercial', 'leads', 'table', 'select', NULL, 'Comercial vê leads'),
  ('comercial', 'leads', 'table', 'insert', NULL, 'Comercial cria leads'),
  ('comercial', 'leads', 'table', 'update', NULL, 'Comercial edita leads'),

  ('comercial', 'contracts', 'column', 'select',
   ARRAY['id', 'client_id', 'title', 'status', 'created_at', 'starts_at'],
   'Comercial vê apenas colunas básicas de contratos'),

  -- FINANCEIRO: vê contratos, parcelas, recebimentos
  ('financeiro', 'contracts', 'table', 'select', NULL, 'Financeiro vê contratos'),
  ('financeiro', 'contracts', 'table', 'update', NULL, 'Financeiro edita contratos'),

  ('financeiro', 'installments', 'table', 'select', NULL, 'Financeiro vê parcelas'),
  ('financeiro', 'installments', 'table', 'insert', NULL, 'Financeiro cria parcelas'),
  ('financeiro', 'installments', 'table', 'update', NULL, 'Financeiro edita parcelas'),

  ('financeiro', 'clients', 'table', 'select', NULL, 'Financeiro vê clientes'),

  -- JURIDICO: vê processos, documentos, prazos
  ('juridico', 'processes', 'table', 'select', NULL, 'Jurídico vê processos'),
  ('juridico', 'processes', 'table', 'insert', NULL, 'Jurídico cria processos'),
  ('juridico', 'processes', 'table', 'update', NULL, 'Jurídico edita processos'),

  ('juridico', 'events', 'table', 'select', NULL, 'Jurídico vê eventos'),
  ('juridico', 'events', 'table', 'insert', NULL, 'Jurídico cria eventos'),
  ('juridico', 'events', 'table', 'update', NULL, 'Jurídico edita eventos'),

  ('juridico', 'documents', 'table', 'select', NULL, 'Jurídico vê documentos'),
  ('juridico', 'documents', 'table', 'insert', NULL, 'Jurídico cria documentos'),
  ('juridico', 'documents', 'table', 'update', NULL, 'Jurídico edita documentos'),

  ('juridico', 'contracts', 'column', 'select',
   ARRAY['id', 'client_id', 'title', 'status', 'starts_at', 'ends_at'],
   'Jurídico vê apenas colunas básicas de contratos'),

  -- COORDENADOR: supervisão geral (sem audit log)
  ('coordenador', 'clients', 'table', 'select', NULL, 'Coordenador vê clientes'),
  ('coordenador', 'leads', 'table', 'select', NULL, 'Coordenador vê leads'),
  ('coordenador', 'processes', 'table', 'select', NULL, 'Coordenador vê processos'),
  ('coordenador', 'contracts', 'table', 'select', NULL, 'Coordenador vê contratos'),
  ('coordenador', 'installments', 'table', 'select', NULL, 'Coordenador vê parcelas'),
  ('coordenador', 'tasks', 'table', 'select', NULL, 'Coordenador vê tarefas'),

  -- ESTAGIARIO: acesso muito restrito
  ('estagiario', 'clients', 'column', 'select',
   ARRAY['id', 'full_name', 'phone', 'email', 'city'],
   'Estagiário vê apenas informações básicas de clientes'),

  ('estagiario', 'tasks', 'table', 'select', NULL, 'Estagiário vê tarefas atribuídas'),
  ('estagiario', 'tasks', 'table', 'update', NULL, 'Estagiário atualiza tarefas'),

  -- RECEPCAO: apenas contatos
  ('recepcao', 'clients', 'column', 'select',
   ARRAY['id', 'full_name', 'phone', 'email', 'whatsapp', 'city'],
   'Recepção vê apenas contatos'),

  ('recepcao', 'events', 'table', 'select', NULL, 'Recepção vê agenda')

ON CONFLICT DO NOTHING;

-- ============================================================================
-- 6. Função para listar permissões de uma role
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_role_permissions(_role public.app_role)
RETURNS TABLE (
  table_name text,
  actions text[],
  scope public.permission_scope,
  allowed_columns text[],
  description text
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    rp.table_name,
    array_agg(DISTINCT rp.action::text ORDER BY rp.action::text),
    rp.scope,
    rp.allowed_columns,
    rp.description
  FROM public.role_permissions rp
  WHERE rp.role = _role AND rp.is_active = true
  GROUP BY rp.table_name, rp.scope, rp.allowed_columns, rp.description
  ORDER BY rp.table_name;
$$;

-- ============================================================================
-- 7. Função para atualizar permissão (com auditoria)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_role_permission(
  _permission_id uuid,
  _allowed_columns text[] DEFAULT NULL,
  _row_condition text DEFAULT NULL,
  _data_rules jsonb DEFAULT NULL,
  _is_active boolean DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();

  -- Verificar se é admin
  IF NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Unauthorized: only admins can modify permissions';
  END IF;

  -- Atualizar permissão
  UPDATE public.role_permissions
  SET
    allowed_columns = COALESCE(_allowed_columns, allowed_columns),
    row_condition = COALESCE(_row_condition, row_condition),
    data_rules = COALESCE(_data_rules, data_rules),
    is_active = COALESCE(_is_active, is_active),
    updated_at = now()
  WHERE id = _permission_id;

  -- Registrar no audit log
  INSERT INTO public.audit_log (
    actor_id, actor_email, table_name, record_id, action, after
  ) SELECT
    v_user_id,
    (SELECT email FROM auth.users WHERE id = v_user_id),
    'role_permissions',
    _permission_id::text,
    'UPDATE',
    (SELECT to_jsonb(rp) FROM public.role_permissions rp WHERE rp.id = _permission_id)
  WHERE EXISTS (SELECT 1 FROM public.role_permissions WHERE id = _permission_id);
END $$;

-- ============================================================================
-- 8. Função para deletar permissão (soft delete com auditoria)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.delete_role_permission(_permission_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user_id uuid;
  v_permission record;
BEGIN
  v_user_id := auth.uid();

  -- Verificar se é admin
  IF NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Unauthorized: only admins can delete permissions';
  END IF;

  -- Obter permissão antes de deletar
  SELECT * INTO v_permission FROM public.role_permissions WHERE id = _permission_id;

  -- Soft delete
  UPDATE public.role_permissions
  SET is_active = false, updated_at = now()
  WHERE id = _permission_id;

  -- Registrar no audit log
  INSERT INTO public.audit_log (
    actor_id, actor_email, table_name, record_id, action,
    before, is_soft_delete, deleted_reason
  ) VALUES (
    v_user_id,
    (SELECT email FROM auth.users WHERE id = v_user_id),
    'role_permissions',
    _permission_id::text,
    'DELETE',
    to_jsonb(v_permission),
    true,
    'Permission revoked'
  );
END $$;

-- ============================================================================
-- 9. Função para criar nova permissão (com validação)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_role_permission(
  _role public.app_role,
  _table_name text,
  _scope public.permission_scope,
  _action public.permission_action,
  _allowed_columns text[] DEFAULT NULL,
  _description text DEFAULT NULL
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_permission_id uuid;
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();

  -- Verificar se é admin
  IF NOT public.is_admin(v_user_id) THEN
    RAISE EXCEPTION 'Unauthorized: only admins can create permissions';
  END IF;

  -- Validar scope/action combination
  IF _scope = 'column' AND _allowed_columns IS NULL THEN
    RAISE EXCEPTION 'allowed_columns required for scope=column';
  END IF;

  -- Criar permissão
  INSERT INTO public.role_permissions (
    role, table_name, scope, action, allowed_columns, description, is_active
  ) VALUES (
    _role, _table_name, _scope, _action, _allowed_columns, _description, true
  )
  RETURNING id INTO v_permission_id;

  -- Registrar no audit log
  INSERT INTO public.audit_log (
    actor_id, actor_email, table_name, record_id, action, after
  ) VALUES (
    v_user_id,
    (SELECT email FROM auth.users WHERE id = v_user_id),
    'role_permissions',
    v_permission_id::text,
    'INSERT',
    (SELECT to_jsonb(rp) FROM public.role_permissions rp WHERE rp.id = v_permission_id)
  );

  RETURN v_permission_id;
END $$;

-- ============================================================================
-- 10. View para gerenciamento de permissões
-- ============================================================================

CREATE OR REPLACE VIEW public.role_permissions_summary AS
SELECT
  rp.id,
  rp.role,
  rp.table_name,
  rp.action,
  rp.scope,
  array_length(rp.allowed_columns, 1) as column_count,
  rp.is_active,
  rp.description,
  rp.created_at,
  rp.updated_at
FROM public.role_permissions rp
ORDER BY rp.role, rp.table_name, rp.action;

GRANT SELECT ON public.role_permissions_summary TO authenticated;

-- ============================================================================
-- COMENTÁRIOS E DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON TABLE public.role_permissions IS
  'Define permissões granulares por role (Kelly, Comercial, Financeiro, Jurídico, etc)';

COMMENT ON TABLE public.access_audit_log IS
  'Rastreia acesso de usuários a dados sensíveis para auditoria';

COMMENT ON TABLE public.user_sessions IS
  'Rastreia login/logout e atividades de sessão de usuários';

COMMENT ON FUNCTION public.get_role_permissions IS
  'Retorna todas as permissões de uma role específica';

COMMENT ON FUNCTION public.create_role_permission IS
  'Cria nova permissão (apenas admin)';

COMMENT ON FUNCTION public.update_role_permission IS
  'Atualiza permissão existente (apenas admin)';

COMMENT ON FUNCTION public.delete_role_permission IS
  'Soft delete de permissão (apenas admin)';
