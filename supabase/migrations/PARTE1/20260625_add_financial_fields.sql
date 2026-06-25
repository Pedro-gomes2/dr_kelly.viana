-- MIGRAÇÃO: Adicionar campos de juros e multa às parcelas
-- Objetivo: Suportar as novas funcionalidades de juros/multa e aprimorar rastreamento
-- Data: 2026-06-25

-- ============================================================================
-- 1. Adicionar campos de juros e multa na tabela installments
-- ============================================================================

ALTER TABLE public.installments
ADD COLUMN IF NOT EXISTS interest numeric(14,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS fine numeric(14,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS installment_number integer,
ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false;

-- Atualizar installment_number baseado em number se existir
UPDATE public.installments
SET installment_number = number
WHERE installment_number IS NULL AND number IS NOT NULL;

-- Se number não existir (migração de coluna)
-- DELETE é opcional - mantém histórico
-- UPDATE public.installments SET installment_number = ROW_NUMBER() OVER (PARTITION BY contract_id ORDER BY due_date)
-- WHERE installment_number IS NULL;

-- ============================================================================
-- 2. Adicionar colunas de auditoria para status
-- ============================================================================

ALTER TABLE public.installments
ADD COLUMN IF NOT EXISTS status_changed_at timestamptz,
ADD COLUMN IF NOT EXISTS status_changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Preencher com created_at para dados existentes
UPDATE public.installments
SET status_changed_at = created_at
WHERE status_changed_at IS NULL;

-- ============================================================================
-- 3. Criar índices para melhorar performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_installments_client ON public.installments(client_id)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_installments_status ON public.installments(status)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_installments_paid_at ON public.installments(paid_at DESC)
  WHERE status = 'paga' AND paid_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_installments_overdue ON public.installments(due_date)
  WHERE status = 'atrasada' AND is_deleted = false;

-- ============================================================================
-- 4. Criar tabela de auditoria para histórico de mudanças de status
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.installment_status_history (
  id bigserial PRIMARY KEY,
  installment_id uuid NOT NULL REFERENCES public.installments(id) ON DELETE CASCADE,
  old_status public.installment_status NOT NULL,
  new_status public.installment_status NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text,
  interest_applied numeric(14,2) DEFAULT 0,
  fine_applied numeric(14,2) DEFAULT 0
);

GRANT SELECT, INSERT ON public.installment_status_history TO authenticated;
GRANT ALL ON public.installment_status_history TO service_role;

ALTER TABLE public.installment_status_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth read status history" ON public.installment_status_history
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "auth insert status history" ON public.installment_status_history
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Criar índices para a tabela de histórico
CREATE INDEX IF NOT EXISTS idx_installment_status_history_installment
  ON public.installment_status_history(installment_id);

CREATE INDEX IF NOT EXISTS idx_installment_status_history_changed_at
  ON public.installment_status_history(changed_at DESC);

CREATE INDEX IF NOT EXISTS idx_installment_status_history_changed_by
  ON public.installment_status_history(changed_by);

-- ============================================================================
-- 5. Trigger para registrar mudanças de status
-- ============================================================================

CREATE OR REPLACE FUNCTION public.tg_audit_installment_status_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Só registra se o status mudou
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.installment_status_history (
      installment_id,
      old_status,
      new_status,
      changed_by,
      interest_applied,
      fine_applied
    ) VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      NEW.status_changed_by,
      COALESCE(NEW.interest - COALESCE(OLD.interest, 0), 0),
      COALESCE(NEW.fine - COALESCE(OLD.fine, 0), 0)
    );
  END IF;

  -- Atualizar timestamp de última mudança de status
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.status_changed_at := now();
  END IF;

  RETURN NEW;
END $$;

-- Criar trigger
DROP TRIGGER IF EXISTS tg_audit_installment_status ON public.installments;
CREATE TRIGGER tg_audit_installment_status
  BEFORE UPDATE ON public.installments
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_audit_installment_status_change();

-- ============================================================================
-- 6. Função para calcular juros e multa
-- ============================================================================

CREATE OR REPLACE FUNCTION public.calculate_installment_fees(
  p_installment_id uuid,
  p_interest_rate numeric DEFAULT 1.0,  -- % ao mês
  p_fine_rate numeric DEFAULT 2.0      -- % de multa
)
RETURNS TABLE (
  original_amount numeric,
  interest_amount numeric,
  fine_amount numeric,
  total_amount numeric,
  days_overdue integer
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_inst record;
  v_due_date date;
  v_days_overdue integer;
  v_original_amount numeric;
  v_interest numeric;
  v_fine numeric;
BEGIN
  -- Buscar parcela
  SELECT id, amount, due_date, status
  INTO v_inst
  FROM public.installments
  WHERE id = p_installment_id;

  IF v_inst IS NULL THEN
    RAISE EXCEPTION 'Parcela não encontrada';
  END IF;

  IF v_inst.status NOT IN ('atrasada', 'pendente') THEN
    RAISE EXCEPTION 'Parcela já paga ou cancelada';
  END IF;

  v_due_date := v_inst.due_date;
  v_days_overdue := GREATEST(0, CURRENT_DATE - v_due_date);
  v_original_amount := v_inst.amount;

  -- Calcular multa (paga uma vez)
  v_fine := CASE
    WHEN v_days_overdue > 0 THEN v_original_amount * (p_fine_rate / 100.0)
    ELSE 0
  END;

  -- Calcular juros (por dia, proporcional ao mês)
  v_interest := CASE
    WHEN v_days_overdue > 0 THEN v_original_amount * (p_interest_rate / 100.0) * (v_days_overdue / 30.0)
    ELSE 0
  END;

  RETURN QUERY SELECT
    v_original_amount,
    ROUND(v_interest, 2),
    ROUND(v_fine, 2),
    ROUND(v_original_amount + v_interest + v_fine, 2),
    v_days_overdue;
END $$;

-- ============================================================================
-- 7. Função para aplicar juros e multa
-- ============================================================================

CREATE OR REPLACE FUNCTION public.apply_fees_to_installment(
  p_installment_id uuid,
  p_interest_rate numeric DEFAULT 1.0,
  p_fine_rate numeric DEFAULT 2.0
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_fees record;
  v_current_user_id uuid;
BEGIN
  v_current_user_id := auth.uid();

  -- Calcular fees
  SELECT * INTO v_fees
  FROM public.calculate_installment_fees(p_installment_id, p_interest_rate, p_fine_rate);

  IF v_fees IS NULL THEN
    RAISE EXCEPTION 'Não foi possível calcular taxas';
  END IF;

  -- Aplicar à parcela
  UPDATE public.installments
  SET
    interest = v_fees.interest_amount,
    fine = v_fees.fine_amount,
    status_changed_by = v_current_user_id,
    status_changed_at = now()
  WHERE id = p_installment_id;

  -- Registrar no histórico
  INSERT INTO public.installment_status_history (
    installment_id,
    old_status,
    new_status,
    changed_by,
    interest_applied,
    fine_applied
  ) VALUES (
    p_installment_id,
    'atrasada',
    'atrasada',
    v_current_user_id,
    v_fees.interest_amount,
    v_fees.fine_amount
  );
END $$;

-- ============================================================================
-- 8. Função para gerar relatório de parcelas por status
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_installments_summary(
  p_client_id uuid DEFAULT NULL,
  p_start_date date DEFAULT CURRENT_DATE - interval '90 days',
  p_end_date date DEFAULT CURRENT_DATE + interval '30 days'
)
RETURNS TABLE (
  status text,
  count bigint,
  total_amount numeric,
  total_interest numeric,
  total_fine numeric,
  total_with_fees numeric
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    i.status::text,
    COUNT(i.id) as count,
    COALESCE(SUM(i.amount), 0) as total_amount,
    COALESCE(SUM(i.interest), 0) as total_interest,
    COALESCE(SUM(i.fine), 0) as total_fine,
    COALESCE(SUM(i.amount + COALESCE(i.interest, 0) + COALESCE(i.fine, 0)), 0) as total_with_fees
  FROM public.installments i
  WHERE
    (p_client_id IS NULL OR i.client_id = p_client_id)
    AND i.due_date BETWEEN p_start_date AND p_end_date
    AND i.is_deleted = false
  GROUP BY i.status
  ORDER BY
    CASE i.status
      WHEN 'paga' THEN 1
      WHEN 'pendente' THEN 2
      WHEN 'atrasada' THEN 3
      WHEN 'cancelada' THEN 4
    END;
$$;

-- ============================================================================
-- 9. Grants e comentários
-- ============================================================================

GRANT EXECUTE ON FUNCTION public.calculate_installment_fees TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_fees_to_installment TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_installments_summary TO authenticated;

COMMENT ON TABLE public.installment_status_history IS
  'Histórico de mudanças de status de parcelas com rastreamento de juros/multa aplicados';

COMMENT ON FUNCTION public.calculate_installment_fees IS
  'Calcula juros e multa para uma parcela atrasada (não aplica, apenas calcula)';

COMMENT ON FUNCTION public.apply_fees_to_installment IS
  'Aplica juros e multa calculados a uma parcela e registra no histórico';

COMMENT ON FUNCTION public.get_installments_summary IS
  'Gera resumo de parcelas agrupadas por status com totalizações';

-- ============================================================================
-- 10. Permissões finais
-- ============================================================================

-- Tentar conceder permissões à sequência se existir
DO $$
BEGIN
  EXECUTE 'GRANT USAGE ON SEQUENCE public.installment_status_history_id_seq TO authenticated';
EXCEPTION WHEN OTHERS THEN
  NULL;  -- Ignora se a sequência não existe com este nome
END $$;
