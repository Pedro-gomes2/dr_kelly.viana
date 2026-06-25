-- Otimizações de Query para Desempenho
-- Data: 2026-06-25

-- ============================================
-- 1. ÍNDICES PARA IA GERENCIAL
-- ============================================

-- Índice para queries de produtividade (tarefas por usuário, período)
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to_created_at
ON tasks (assigned_to, created_at DESC);

-- Índice para queries de receita (contratos por data)
CREATE INDEX IF NOT EXISTS idx_contracts_status_date
ON contracts (status, created_at DESC);

-- Índice para queries de leads (funil por stage)
CREATE INDEX IF NOT EXISTS idx_leads_stage_created_at
ON leads (stage, created_at DESC);

-- ============================================
-- 2. ÍNDICES PARA COURT INTEGRATION
-- ============================================

-- Índice para sincronização de processos
CREATE INDEX IF NOT EXISTS idx_court_processes_number_status
ON court_processes (process_number, status);

-- Índice para audiências próximas
CREATE INDEX IF NOT EXISTS idx_court_hearings_date
ON court_hearings (scheduled_at DESC);

-- Índice para documentos por processo
CREATE INDEX IF NOT EXISTS idx_court_documents_process_id
ON court_documents (process_id);

-- ============================================
-- 3. ÍNDICES PARA FILTROS COMUNS
-- ============================================

-- Índice composto para queries de clientes com contratos
CREATE INDEX IF NOT EXISTS idx_contracts_client_status_date
ON contracts (client_id, status, created_at DESC);

-- Índice para busca de leads por cliente
CREATE INDEX IF NOT EXISTS idx_leads_client_stage
ON leads (client_id, stage);

-- ============================================
-- 4. MATERIALIZED VIEW PARA IA INSIGHTS
-- ============================================

-- View para resumo de produtividade (atualizar diariamente via cron)
CREATE OR REPLACE VIEW mv_productivity_summary AS
SELECT
  assigned_to,
  COUNT(*) as tasks_completed,
  AVG(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) * 100 as completion_rate,
  DATE_TRUNC('day', NOW()) as report_date
FROM tasks
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY assigned_to;

-- View para resumo financeiro
CREATE OR REPLACE VIEW mv_financial_summary AS
SELECT
  client_id,
  SUM(CASE WHEN status = 'active' THEN value ELSE 0 END) as active_revenue,
  SUM(CASE WHEN status = 'at_risk' THEN value ELSE 0 END) as at_risk_revenue,
  COUNT(*) as total_contracts,
  DATE_TRUNC('day', NOW()) as report_date
FROM contracts
WHERE created_at >= NOW() - INTERVAL '365 days'
GROUP BY client_id;

-- View para resumo de leads
CREATE OR REPLACE VIEW mv_leads_summary AS
SELECT
  stage,
  COUNT(*) as stage_count,
  AVG(estimated_value) as avg_value,
  DATE_TRUNC('day', NOW()) as report_date
FROM leads
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY stage;

-- ============================================
-- 5. CONFIGURAÇÃO DE AUTOVACUUM
-- ============================================

-- Tabelas críticas para leitura - reduzir autovacuum
ALTER TABLE tasks SET (autovacuum_vacuum_scale_factor = 0.01, autovacuum_analyze_scale_factor = 0.005);
ALTER TABLE contracts SET (autovacuum_vacuum_scale_factor = 0.01, autovacuum_analyze_scale_factor = 0.005);
ALTER TABLE leads SET (autovacuum_vacuum_scale_factor = 0.01, autovacuum_analyze_scale_factor = 0.005);

-- ============================================
-- 6. PARTICIONAMENTO (opcional, para scale)
-- ============================================

-- Comentário: Se o volume de dados crescer significativamente,
-- considerar particionar court_processes por ano
-- CREATE TABLE court_processes_2024 PARTITION OF court_processes
--   FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
