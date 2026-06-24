-- ============================================================================
-- FINAL FIX: Limpar estado e reconstruir corretamente
-- ============================================================================

-- 1. DROP de qualquer tabela ou versão antiga
DROP TABLE IF EXISTS public.audit_trail_2026_06 CASCADE;
DROP TABLE IF EXISTS public.audit_trail CASCADE;

-- 2. Aguardar um momento para garantir que foi deletado
-- (PostgreSQL precisa de um momento para sincronizar)

-- 3. Criar tabela audit_trail SIMPLES (SEM partição)
CREATE TABLE public.audit_trail (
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

-- 4. Criar índices para performance
CREATE INDEX idx_audit_trail_occurred_at ON public.audit_trail(occurred_at DESC);
CREATE INDEX idx_audit_trail_actor ON public.audit_trail(actor_id);
CREATE INDEX idx_audit_trail_table ON public.audit_trail(table_name);

-- 5. Dar permissões
GRANT SELECT ON public.audit_trail TO authenticated;
GRANT INSERT, SELECT ON public.audit_trail TO service_role;

-- 6. RLS: apenas admins leem
ALTER TABLE public.audit_trail ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admins_read_audit_trail" ON public.audit_trail;
CREATE POLICY "admins_read_audit_trail" ON public.audit_trail
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role IN ('kelly', 'super_admin')
    )
  );

-- 7. Verificação final
SELECT
  'Table created successfully' as status,
  COUNT(*) as column_count
FROM information_schema.columns
WHERE table_name = 'audit_trail'
GROUP BY table_name;

-- 8. Listar índices criados
SELECT
  indexname,
  tablename
FROM pg_indexes
WHERE tablename = 'audit_trail'
ORDER BY indexname;
