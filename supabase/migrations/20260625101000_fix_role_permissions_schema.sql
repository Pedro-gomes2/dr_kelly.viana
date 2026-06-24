-- HOTFIX: Corrigir schema da tabela role_permissions
-- Se a migração anterior foi aplicada com erro, executar este script

-- Verificar se created_by existe e remover
ALTER TABLE public.role_permissions
DROP COLUMN IF EXISTS created_by CASCADE;

-- Garantir que as colunas necessárias existem
ALTER TABLE public.role_permissions
ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;

-- Recriar permissões pré-configuradas (se foi deletado por erro)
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

  -- COMERCIAL
  ('comercial', 'clients', 'table', 'select', NULL, 'Comercial vê clientes'),
  ('comercial', 'clients', 'table', 'insert', NULL, 'Comercial cria clientes'),
  ('comercial', 'clients', 'table', 'update', NULL, 'Comercial edita clientes'),

  ('comercial', 'leads', 'table', 'select', NULL, 'Comercial vê leads'),
  ('comercial', 'leads', 'table', 'insert', NULL, 'Comercial cria leads'),
  ('comercial', 'leads', 'table', 'update', NULL, 'Comercial edita leads'),

  ('comercial', 'contracts', 'column', 'select', ARRAY['id', 'client_id', 'title', 'status', 'created_at', 'starts_at'], 'Comercial vê apenas colunas básicas de contratos'),

  -- FINANCEIRO
  ('financeiro', 'contracts', 'table', 'select', NULL, 'Financeiro vê contratos'),
  ('financeiro', 'contracts', 'table', 'update', NULL, 'Financeiro edita contratos'),

  ('financeiro', 'installments', 'table', 'select', NULL, 'Financeiro vê parcelas'),
  ('financeiro', 'installments', 'table', 'insert', NULL, 'Financeiro cria parcelas'),
  ('financeiro', 'installments', 'table', 'update', NULL, 'Financeiro edita parcelas'),

  ('financeiro', 'clients', 'table', 'select', NULL, 'Financeiro vê clientes'),

  -- JURIDICO
  ('juridico', 'processes', 'table', 'select', NULL, 'Jurídico vê processos'),
  ('juridico', 'processes', 'table', 'insert', NULL, 'Jurídico cria processos'),
  ('juridico', 'processes', 'table', 'update', NULL, 'Jurídico edita processos'),

  ('juridico', 'events', 'table', 'select', NULL, 'Jurídico vê eventos'),
  ('juridico', 'events', 'table', 'insert', NULL, 'Jurídico cria eventos'),
  ('juridico', 'events', 'table', 'update', NULL, 'Jurídico edita eventos'),

  ('juridico', 'documents', 'table', 'select', NULL, 'Jurídico vê documentos'),
  ('juridico', 'documents', 'table', 'insert', NULL, 'Jurídico cria documentos'),
  ('juridico', 'documents', 'table', 'update', NULL, 'Jurídico edita documentos'),

  ('juridico', 'contracts', 'column', 'select', ARRAY['id', 'client_id', 'title', 'status', 'starts_at', 'ends_at'], 'Jurídico vê apenas colunas básicas de contratos'),

  -- COORDENADOR
  ('coordenador', 'clients', 'table', 'select', NULL, 'Coordenador vê clientes'),
  ('coordenador', 'leads', 'table', 'select', NULL, 'Coordenador vê leads'),
  ('coordenador', 'processes', 'table', 'select', NULL, 'Coordenador vê processos'),
  ('coordenador', 'contracts', 'table', 'select', NULL, 'Coordenador vê contratos'),
  ('coordenador', 'installments', 'table', 'select', NULL, 'Coordenador vê parcelas'),
  ('coordenador', 'tasks', 'table', 'select', NULL, 'Coordenador vê tarefas'),

  -- ESTAGIARIO
  ('estagiario', 'clients', 'column', 'select', ARRAY['id', 'full_name', 'phone', 'email', 'city'], 'Estagiário vê apenas informações básicas de clientes'),
  ('estagiario', 'tasks', 'table', 'select', NULL, 'Estagiário vê tarefas atribuídas'),
  ('estagiario', 'tasks', 'table', 'update', NULL, 'Estagiário atualiza tarefas'),

  -- RECEPCAO
  ('recepcao', 'clients', 'column', 'select', ARRAY['id', 'full_name', 'phone', 'email', 'whatsapp', 'city'], 'Recepção vê apenas contatos'),
  ('recepcao', 'events', 'table', 'select', NULL, 'Recepção vê agenda')

ON CONFLICT DO NOTHING;

-- Verificar que tudo está OK
SELECT COUNT(*) as total_permissions FROM public.role_permissions WHERE is_active = true;
