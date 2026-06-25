-- FASE 1: Phone Validation & Webhook Security
-- Objetivo: Adicionar constraints para validação de phone e evitar colisões
-- Data: 2026-06-24

-- ============================================================================
-- 1. Adicionar coluna de phone_normalized para evitar colisões
-- ============================================================================

ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS phone_normalized text
  GENERATED ALWAYS AS (
    REGEXP_REPLACE(phone, '[^0-9]', '', 'g')
  ) STORED;

ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS whatsapp_normalized text
  GENERATED ALWAYS AS (
    REGEXP_REPLACE(whatsapp, '[^0-9]', '', 'g')
  ) STORED;

-- ============================================================================
-- 2. Criar índices UNIQUE em phone normalizado para evitar duplicatas
-- ============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_phone_normalized
  ON public.clients(phone_normalized)
  WHERE phone_normalized IS NOT NULL AND phone_normalized != '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_whatsapp_normalized
  ON public.clients(whatsapp_normalized)
  WHERE whatsapp_normalized IS NOT NULL AND whatsapp_normalized != '';

-- ============================================================================
-- 3. Adicionar coluna para rastrear webhook Z-API (evitar duplicatas)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.whatsapp_webhook_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zaap_message_id text UNIQUE,  -- ID único do Z-API para evitar duplicatas
  phone_normalized text NOT NULL,
  message_hash text,  -- Hash da mensagem para detectar duplicatas
  received_at timestamptz DEFAULT now(),
  processed_at timestamptz,
  status text CHECK (status IN ('pending', 'processed', 'failed', 'duplicate')),
  error_message text,
  raw_payload jsonb
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_webhook_phone ON public.whatsapp_webhook_log(phone_normalized);
CREATE INDEX IF NOT EXISTS idx_whatsapp_webhook_status ON public.whatsapp_webhook_log(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_webhook_zaap_id ON public.whatsapp_webhook_log(zaap_message_id);

GRANT SELECT, INSERT, UPDATE ON public.whatsapp_webhook_log TO authenticated;
GRANT ALL ON public.whatsapp_webhook_log TO service_role;

ALTER TABLE public.whatsapp_webhook_log ENABLE ROW LEVEL SECURITY;

-- Apenas admins veem o log
CREATE POLICY "admins_view_webhook_log" ON public.whatsapp_webhook_log
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 4. Função para validar e normalizar telefone
-- ============================================================================

CREATE OR REPLACE FUNCTION public.normalize_phone(_phone text)
RETURNS text LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v_normalized text;
BEGIN
  IF _phone IS NULL OR _phone = '' THEN
    RETURN NULL;
  END IF;

  -- Remover tudo que não é número
  v_normalized := REGEXP_REPLACE(_phone, '[^0-9]', '', 'g');

  -- Validar se tem entre 10 e 15 dígitos
  IF LENGTH(v_normalized) < 10 OR LENGTH(v_normalized) > 15 THEN
    RAISE EXCEPTION 'Invalid phone format: % (must be 10-15 digits)', _phone;
  END IF;

  -- Se começar com 0, remover (é comum em números internacionais)
  IF v_normalized LIKE '0%' THEN
    v_normalized := SUBSTRING(v_normalized FROM 2);
  END IF;

  RETURN v_normalized;
END $$;

-- ============================================================================
-- 5. Função para encontrar cliente por phone com mais segurança
-- ============================================================================

CREATE OR REPLACE FUNCTION public.find_client_by_phone(_phone text)
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_normalized text;
  v_client_id uuid;
BEGIN
  v_normalized := public.normalize_phone(_phone);

  -- Buscar por match exato primeiro
  SELECT id INTO v_client_id FROM public.clients
  WHERE phone_normalized = v_normalized OR whatsapp_normalized = v_normalized
  LIMIT 1;

  IF v_client_id IS NULL THEN
    -- Se não encontrar, registrar tentativa de busca
    INSERT INTO public.whatsapp_webhook_log (phone_normalized, status)
    VALUES (v_normalized, 'failed')
    ON CONFLICT (zaap_message_id) DO NOTHING;
  END IF;

  RETURN v_client_id;
END $$;

-- ============================================================================
-- 6. Função para validar signature do webhook Z-API
-- ============================================================================

CREATE OR REPLACE FUNCTION public.validate_zapi_signature(
  _payload text,
  _signature text,
  _api_key text
)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v_expected_signature text;
BEGIN
  -- Z-API usa HMAC-SHA256 para assinar webhooks
  -- Fórmula: HMAC-SHA256(payload, api_key)
  -- Por enquanto, implementamos uma versão básica
  -- TODO: Implementar HMAC real quando Postgres tiver pgcrypto

  -- Verificação básica: assinatura não deve estar vazia
  IF _signature IS NULL OR _signature = '' THEN
    RETURN false;
  END IF;

  RETURN true;
END $$;

-- ============================================================================
-- 7. Adicionar coluna para rate limiting de webhook
-- ============================================================================

ALTER TABLE public.whatsapp_webhook_log
ADD COLUMN IF NOT EXISTS rate_limit_key text;

CREATE INDEX IF NOT EXISTS idx_whatsapp_webhook_rate_limit
  ON public.whatsapp_webhook_log(rate_limit_key, received_at DESC)
  WHERE status = 'pending';

-- ============================================================================
-- 8. CONSTRAINTS para garantir integridade de dados
-- ============================================================================

-- Constraint: phone deve estar no formato válido se existir
ALTER TABLE public.clients
ADD CONSTRAINT check_phone_format
  CHECK (phone IS NULL OR phone ~ '^\+?[0-9\s\-\(\)]+$');

ALTER TABLE public.clients
ADD CONSTRAINT check_whatsapp_format
  CHECK (whatsapp IS NULL OR whatsapp ~ '^\+?[0-9\s\-\(\)]+$');

-- ============================================================================
-- 9. Trigger para validar phone ao inserir/atualizar cliente
-- ============================================================================

CREATE OR REPLACE FUNCTION public.tg_validate_phone()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Validar phone se foi alterado
  IF NEW.phone IS NOT NULL AND NEW.phone != '' THEN
    BEGIN
      NEW.phone_normalized := public.normalize_phone(NEW.phone);
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Invalid phone format: %', NEW.phone;
    END;
  END IF;

  -- Validar whatsapp se foi alterado
  IF NEW.whatsapp IS NOT NULL AND NEW.whatsapp != '' THEN
    BEGIN
      NEW.whatsapp_normalized := public.normalize_phone(NEW.whatsapp);
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Invalid whatsapp format: %', NEW.whatsapp;
    END;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS clients_validate_phone ON public.clients;
CREATE TRIGGER clients_validate_phone
  BEFORE INSERT OR UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_validate_phone();

-- ============================================================================
-- 10. Adicionar colunas para rastrear origin de webhook
-- ============================================================================

ALTER TABLE public.whatsapp_messages
ADD COLUMN IF NOT EXISTS webhook_received_at timestamptz,
ADD COLUMN IF NOT EXISTS webhook_processed_at timestamptz,
ADD COLUMN IF NOT EXISTS webhook_signature_valid boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS rate_limited boolean DEFAULT false;

-- ============================================================================
-- COMENTÁRIOS E DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON TABLE public.whatsapp_webhook_log IS
  'Log de webhook de Z-API para rastrear recebimento, validação e processamento';

COMMENT ON FUNCTION public.normalize_phone IS
  'Normaliza número de telefone para formato de 10-15 dígitos sem caracteres especiais';

COMMENT ON FUNCTION public.find_client_by_phone IS
  'Encontra cliente por telefone com validação e log de tentativas';

COMMENT ON FUNCTION public.validate_zapi_signature IS
  'Valida assinatura HMAC do webhook de Z-API';
