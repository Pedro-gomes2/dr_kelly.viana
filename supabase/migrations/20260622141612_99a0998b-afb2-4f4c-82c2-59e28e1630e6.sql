
DO $$ BEGIN
  CREATE TYPE public.contract_status AS ENUM ('rascunho','ativo','suspenso','concluido','cancelado');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.billing_type AS ENUM ('avulso','entrada_parcelas','recorrente','exito');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.installment_status AS ENUM ('pendente','paga','atrasada','cancelada');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.document_category AS ENUM ('contrato','procuracao','rg_cpf','comprovante','peticao','decisao','laudo','financeiro','outro');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.insight_kind AS ENUM ('oportunidade','risco','produtividade','financeiro','operacional');
EXCEPTION WHEN duplicate_object THEN null; END $$;

ALTER TYPE public.alert_kind ADD VALUE IF NOT EXISTS 'installment_overdue';

CREATE TABLE public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  billing_type public.billing_type NOT NULL DEFAULT 'entrada_parcelas',
  status public.contract_status NOT NULL DEFAULT 'ativo',
  total_value numeric(14,2) NOT NULL DEFAULT 0,
  entry_value numeric(14,2) DEFAULT 0,
  installments_count integer DEFAULT 1,
  success_fee_pct numeric(5,2),
  signed_at date,
  starts_at date DEFAULT CURRENT_DATE,
  ends_at date,
  responsible_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contracts TO authenticated;
GRANT ALL ON public.contracts TO service_role;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read contracts" ON public.contracts FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth write contracts" ON public.contracts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update contracts" ON public.contracts FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth delete contracts" ON public.contracts FOR DELETE TO authenticated USING (true);
CREATE TRIGGER trg_contracts_updated_at BEFORE UPDATE ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE INDEX idx_contracts_client ON public.contracts(client_id) WHERE is_deleted = false;

CREATE TABLE public.installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  number integer NOT NULL DEFAULT 1,
  amount numeric(14,2) NOT NULL,
  due_date date NOT NULL,
  paid_at date,
  payment_method text,
  status public.installment_status NOT NULL DEFAULT 'pendente',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.installments TO authenticated;
GRANT ALL ON public.installments TO service_role;
ALTER TABLE public.installments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read installments" ON public.installments FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth write installments" ON public.installments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update installments" ON public.installments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth delete installments" ON public.installments FOR DELETE TO authenticated USING (true);
CREATE TRIGGER trg_installments_updated_at BEFORE UPDATE ON public.installments FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE INDEX idx_installments_contract ON public.installments(contract_id);
CREATE INDEX idx_installments_due ON public.installments(due_date) WHERE status IN ('pendente','atrasada');

CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  process_id uuid REFERENCES public.processes(id) ON DELETE SET NULL,
  contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  title text NOT NULL,
  category public.document_category NOT NULL DEFAULT 'outro',
  storage_path text NOT NULL,
  mime_type text,
  size_bytes bigint,
  tags text[] DEFAULT '{}',
  description text,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read documents" ON public.documents FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth write documents" ON public.documents FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update documents" ON public.documents FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth delete documents" ON public.documents FOR DELETE TO authenticated USING (true);
CREATE TRIGGER trg_documents_updated_at BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE INDEX idx_documents_client ON public.documents(client_id) WHERE is_deleted = false;

CREATE TABLE public.insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind public.insight_kind NOT NULL,
  severity public.alert_severity NOT NULL DEFAULT 'info',
  title text NOT NULL,
  content text NOT NULL,
  metrics jsonb DEFAULT '{}'::jsonb,
  generated_by text DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.insights TO authenticated;
GRANT ALL ON public.insights TO service_role;
ALTER TABLE public.insights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read insights" ON public.insights FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert insights" ON public.insights FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth delete insights" ON public.insights FOR DELETE TO authenticated USING (true);
CREATE INDEX idx_insights_created ON public.insights(created_at DESC);

CREATE OR REPLACE FUNCTION public.mark_overdue_installments()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_inst record; v_count integer := 0;
BEGIN
  FOR v_inst IN
    SELECT i.*, c.full_name AS client_name
    FROM public.installments i JOIN public.clients c ON c.id = i.client_id
    WHERE i.status = 'pendente' AND i.due_date < CURRENT_DATE
  LOOP
    UPDATE public.installments SET status = 'atrasada' WHERE id = v_inst.id;
    INSERT INTO public.alerts (kind, severity, title, message, client_id)
    VALUES ('installment_overdue','critical',
      'Parcela vencida: ' || v_inst.client_name,
      'Parcela ' || v_inst.number::text || ' de R$ ' || to_char(v_inst.amount,'FM999G999G990D00')
        || ' venceu em ' || to_char(v_inst.due_date,'DD/MM/YYYY'),
      v_inst.client_id);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END; $$;

CREATE OR REPLACE FUNCTION public.office_kpis()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v jsonb;
BEGIN
  SELECT jsonb_build_object(
    'revenue_paid_30d', COALESCE((SELECT SUM(amount) FROM installments WHERE status='paga' AND paid_at >= CURRENT_DATE - 30), 0),
    'revenue_paid_total', COALESCE((SELECT SUM(amount) FROM installments WHERE status='paga'), 0),
    'open_amount', COALESCE((SELECT SUM(amount) FROM installments WHERE status='pendente'), 0),
    'overdue_amount', COALESCE((SELECT SUM(amount) FROM installments WHERE status='atrasada'), 0),
    'overdue_count', (SELECT COUNT(*) FROM installments WHERE status='atrasada'),
    'active_contracts', (SELECT COUNT(*) FROM contracts WHERE status='ativo' AND is_deleted=false),
    'contracted_value', COALESCE((SELECT SUM(total_value) FROM contracts WHERE status='ativo' AND is_deleted=false), 0),
    'clients_total', (SELECT COUNT(*) FROM clients WHERE is_deleted=false),
    'leads_total', (SELECT COUNT(*) FROM leads WHERE is_deleted=false),
    'leads_won', (SELECT COUNT(*) FROM leads WHERE stage IN ('contrato_assinado','documentacao','processo_ativo','cliente_encerrado') AND is_deleted=false),
    'processes_active', (SELECT COUNT(*) FROM processes WHERE status='ativo' AND is_deleted=false),
    'tasks_open', (SELECT COUNT(*) FROM tasks WHERE status<>'done' AND is_deleted=false),
    'tasks_overdue', (SELECT COUNT(*) FROM tasks WHERE status<>'done' AND is_deleted=false AND due_at < now()),
    'documents_total', (SELECT COUNT(*) FROM documents WHERE is_deleted=false)
  ) INTO v;
  RETURN v;
END; $$;

SELECT cron.schedule(
  'mark-overdue-installments-daily',
  '5 3 * * *',
  $$ SELECT public.mark_overdue_installments(); $$
);
