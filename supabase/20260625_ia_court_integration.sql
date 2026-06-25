-- ============================================================================
-- MIGRATION: IA Gerencial + Court Integration
-- Objetivo: Adicionar tabelas para IA (3-pilares) + Integração com Tribunais
-- Data: 2026-06-25
-- ============================================================================

-- ============================================================================
-- ENUM TYPES
-- ============================================================================

CREATE TYPE court_system AS ENUM ('cnj', 'inss', 'tj', 'trt');
CREATE TYPE court_document_type AS ENUM ('ruling', 'decision', 'hearing_notice', 'appeal', 'petition');
CREATE TYPE hearing_status AS ENUM ('scheduled', 'adjourned', 'held', 'cancelled', 'postponed');
CREATE TYPE case_status_type AS ENUM ('pending', 'active', 'suspended', 'concluded', 'appealed');
CREATE TYPE insight_type AS ENUM ('productivity', 'financial', 'lead_intelligence');

-- ============================================================================
-- COURT INTEGRATION TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS court_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  process_id uuid NOT NULL REFERENCES public.processes(id) ON DELETE CASCADE,
  court_system court_system NOT NULL,
  external_id varchar(255) UNIQUE NOT NULL,
  last_synced_at timestamptz,
  sync_status varchar(50) DEFAULT 'pending',
  sync_error_message text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS court_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  court_integration_id uuid NOT NULL REFERENCES public.court_integrations(id) ON DELETE CASCADE,
  document_type court_document_type NOT NULL,
  title varchar(500),
  document_date date,
  content text,
  pdf_url varchar(500),
  importance_score integer DEFAULT 50,
  status varchar(50) DEFAULT 'new',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS court_hearings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  court_integration_id uuid NOT NULL REFERENCES public.court_integrations(id) ON DELETE CASCADE,
  hearing_date timestamp NOT NULL,
  hearing_time time,
  court_room varchar(100),
  judge_name varchar(255),
  status hearing_status DEFAULT 'scheduled',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS court_case_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  court_integration_id uuid NOT NULL REFERENCES public.court_integrations(id) ON DELETE CASCADE,
  status_type case_status_type NOT NULL,
  status_date date,
  description text,
  recorded_at timestamptz DEFAULT now()
);

-- ============================================================================
-- AI INSIGHTS TABLES (3-PILARES)
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_insights_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  insight_type insight_type NOT NULL,
  metric_key varchar(255),
  metric_value jsonb,
  calculation_params jsonb,
  calculated_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  team_member_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE(insight_type, metric_key, team_member_id)
);

CREATE TABLE IF NOT EXISTS productivity_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_member_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  date_recorded date NOT NULL,
  tasks_completed integer DEFAULT 0,
  tasks_overdue integer DEFAULT 0,
  tasks_abandoned integer DEFAULT 0,
  processes_updated integer DEFAULT 0,
  bottleneck_area varchar(255),
  efficiency_score numeric(5,2),
  created_at timestamptz DEFAULT now(),
  UNIQUE(team_member_id, date_recorded)
);

CREATE TABLE IF NOT EXISTS financial_forecasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  forecast_period varchar(20),
  revenue_predicted numeric(18,2),
  revenue_baseline numeric(18,2),
  default_risk numeric(5,2),
  at_risk_contracts jsonb,
  trend_direction varchar(10),
  confidence_level numeric(5,2),
  calculated_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lead_intelligence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage varchar(50) NOT NULL,
  conversion_rate numeric(5,2),
  loss_reason_distribution jsonb,
  win_pattern_keywords jsonb,
  opportunity_score numeric(5,2),
  sample_size integer,
  analyzed_at timestamptz DEFAULT now(),
  UNIQUE(stage)
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_court_integrations_process ON public.court_integrations(process_id);
CREATE INDEX IF NOT EXISTS idx_court_integrations_system ON public.court_integrations(court_system);
CREATE INDEX IF NOT EXISTS idx_court_documents_integration ON public.court_documents(court_integration_id);
CREATE INDEX IF NOT EXISTS idx_court_hearings_date ON public.court_hearings(hearing_date DESC);
CREATE INDEX IF NOT EXISTS idx_ai_insights_cache_type ON public.ai_insights_cache(insight_type);
CREATE INDEX IF NOT EXISTS idx_productivity_metrics_date ON public.productivity_metrics(date_recorded DESC);
CREATE INDEX IF NOT EXISTS idx_financial_forecasts_period ON public.financial_forecasts(forecast_period);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE public.court_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.court_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.court_hearings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.court_case_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.productivity_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_intelligence ENABLE ROW LEVEL SECURITY;

-- Court Integration: Only authenticated users can read/write
CREATE POLICY "Court data accessible to authenticated" ON public.court_integrations
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Court data insertable" ON public.court_integrations
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Court data updatable" ON public.court_integrations
  FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Court documents readable" ON public.court_documents
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Court documents insertable" ON public.court_documents
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Court hearings readable" ON public.court_hearings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Court hearings insertable" ON public.court_hearings
  FOR INSERT TO authenticated WITH CHECK (true);

-- AI Insights: Team members see only their own metrics
CREATE POLICY "Own productivity metrics" ON public.productivity_metrics
  FOR SELECT TO authenticated USING (team_member_id = auth.uid());

-- Financial forecasts: All authenticated users (sensitive, but shared)
CREATE POLICY "Financial forecasts readable" ON public.financial_forecasts
  FOR SELECT TO authenticated USING (true);

-- Lead intelligence: All authenticated users
CREATE POLICY "Lead intelligence readable" ON public.lead_intelligence
  FOR SELECT TO authenticated USING (true);

-- ============================================================================
-- GRANTS
-- ============================================================================

GRANT SELECT, INSERT, UPDATE ON public.court_integrations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.court_documents TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.court_hearings TO authenticated;
GRANT SELECT, INSERT ON public.court_case_status TO authenticated;
GRANT SELECT, INSERT ON public.ai_insights_cache TO authenticated;
GRANT SELECT, INSERT ON public.productivity_metrics TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.financial_forecasts TO authenticated;
GRANT SELECT ON public.lead_intelligence TO authenticated;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE public.court_integrations IS 'Links processes to external court systems (CNJ, INSS, TJ, TRT)';
COMMENT ON TABLE public.court_documents IS 'Stores court rulings, decisions, and documents';
COMMENT ON TABLE public.court_hearings IS 'Tracks scheduled court hearings and their status';
COMMENT ON TABLE public.court_case_status IS 'Historical record of case status changes';
COMMENT ON TABLE public.ai_insights_cache IS 'Caches AI-generated insights (productivity, financial, leads)';
COMMENT ON TABLE public.productivity_metrics IS 'Pillar 1: Team productivity metrics (tasks completed/overdue/abandoned)';
COMMENT ON TABLE public.financial_forecasts IS 'Pillar 2: Financial forecasting (revenue prediction, default risk)';
COMMENT ON TABLE public.lead_intelligence IS 'Pillar 3: Lead intelligence (conversion rates, loss reasons, patterns)';
