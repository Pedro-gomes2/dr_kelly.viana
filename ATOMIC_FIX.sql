-- ATOMIC FIX - Executa tudo em uma transação

BEGIN;

-- 1. Limpar
DROP TABLE IF EXISTS public.audit_trail CASCADE;
DROP POLICY IF EXISTS "admins_read_audit_trail" ON public.audit_trail;

-- 2. Criar tabela
CREATE TABLE public.audit_trail (
  id bigserial PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid NOT NULL,
  actor_email text,
  table_name text NOT NULL,
  record_id text NOT NULL,
  action text NOT NULL,
  before_state jsonb,
  after_state jsonb,
  changed_fields text[],
  reason text,
  ip_address text,
  user_agent text
);

-- 3. Índices
CREATE INDEX idx_audit_trail_occurred_at ON public.audit_trail(occurred_at DESC);
CREATE INDEX idx_audit_trail_actor ON public.audit_trail(actor_id);
CREATE INDEX idx_audit_trail_table ON public.audit_trail(table_name);

-- 4. Permissões e RLS
GRANT SELECT ON public.audit_trail TO authenticated;
GRANT INSERT, SELECT ON public.audit_trail TO service_role;
ALTER TABLE public.audit_trail ENABLE ROW LEVEL SECURITY;

-- 5. Policy
CREATE POLICY "admins_read_audit_trail" ON public.audit_trail
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

COMMIT;

-- Verificação
SELECT 'Success!' as status, COUNT(*) as rows FROM public.audit_trail;
