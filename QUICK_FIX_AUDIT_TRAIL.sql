-- ============================================================================
-- QUICK FIX 2: Criar audit_trail SEM partição
-- ============================================================================
-- Execute isto no SQL Editor do Supabase para corrigir o erro de partição

-- Drop table se existe (com partições problemáticas)
DROP TABLE IF EXISTS public.audit_trail CASCADE;

-- Criar tabela SEM partição (simples e confiável)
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

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_audit_trail_occurred_at ON public.audit_trail(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_trail_actor ON public.audit_trail(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_trail_table ON public.audit_trail(table_name);

-- Grants
GRANT SELECT ON public.audit_trail TO authenticated;
GRANT INSERT, SELECT ON public.audit_trail TO service_role;

-- RLS: apenas admins leem
ALTER TABLE public.audit_trail ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admins_read_audit_trail" ON public.audit_trail;
CREATE POLICY "admins_read_audit_trail" ON public.audit_trail
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- Verificar que foi criada
SELECT
  table_name,
  column_name
FROM information_schema.columns
WHERE table_name = 'audit_trail'
ORDER BY ordinal_position;
-- Resultado esperado: 12 colunas (id, occurred_at, actor_id, actor_email, table_name, record_id, action, before_state, after_state, changed_fields, reason, ip_address, user_agent)
