-- ============================================================================
-- QUICK FIX: Adicionar colunas created_by faltantes
-- ============================================================================
-- Execute isto no SQL Editor do Supabase para corrigir o erro imediatamente

-- Adicionar created_by onde falta (sem duplicar se já existe)
ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS created_by uuid;

ALTER TABLE public.contracts
ADD COLUMN IF NOT EXISTS created_by uuid;

ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS created_by uuid;

ALTER TABLE public.processes
ADD COLUMN IF NOT EXISTS created_by uuid;

-- Adicionar soft delete columns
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

-- Verificar que funcionou
SELECT
  table_name,
  column_name
FROM information_schema.columns
WHERE table_name IN ('clients', 'contracts', 'documents', 'processes')
AND column_name IN ('created_by', 'is_deleted')
ORDER BY table_name, column_name;
-- Resultado esperado: 8 linhas (2 colunas x 4 tabelas)
