-- BULLETPROOF FIX - Ignora erros de DROP

-- 1. Criar tabela APENAS se não existir
CREATE TABLE IF NOT EXISTS public.audit_trail (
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

-- 2. Criar índices APENAS se não existirem
CREATE INDEX IF NOT EXISTS idx_audit_trail_occurred_at ON public.audit_trail(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_trail_actor ON public.audit_trail(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_trail_table ON public.audit_trail(table_name);

-- 3. Dar permissões (pode rodar múltiplas vezes sem erro)
GRANT SELECT ON public.audit_trail TO authenticated;
GRANT INSERT, SELECT ON public.audit_trail TO service_role;

-- 4. Enable RLS (pode rodar múltiplas vezes)
ALTER TABLE public.audit_trail ENABLE ROW LEVEL SECURITY;

-- 5. Criar policy APENAS se não existir
DO $$
BEGIN
  CREATE POLICY "admins_read_audit_trail" ON public.audit_trail
    FOR SELECT TO authenticated
    USING (public.is_admin(auth.uid()));
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

-- Verificação final
SELECT 'Setup complete!' as status;
SELECT table_name FROM information_schema.tables WHERE table_name = 'audit_trail';
