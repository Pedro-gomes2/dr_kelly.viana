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
CREATE INDEX IF NOT EXISTS idx_processes_number_status
ON processes (cnj_number, status);

-- Índice para eventos próximos
CREATE INDEX IF NOT EXISTS idx_events_starts_at
ON events (starts_at DESC);

-- Índice para documentos por processo
CREATE INDEX IF NOT EXISTS idx_documents_process_id
ON documents (process_id);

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
-- 4. VIEWS PARA IA INSIGHTS
-- ============================================

-- View para resumo de produtividade (atualizar diariamente via cron)
CREATE OR REPLACE VIEW v_productivity_summary AS
SELECT
  assigned_to,
  COUNT(*) as tasks_completed,
  ROUND(AVG(CASE WHEN status = 'done' THEN 1 ELSE 0 END) * 100, 2) as completion_rate,
  DATE_TRUNC('day', NOW()) as report_date
FROM tasks
WHERE is_deleted = false AND created_at >= NOW() - INTERVAL '30 days'
GROUP BY assigned_to;

-- View para resumo financeiro
CREATE OR REPLACE VIEW v_financial_summary AS
SELECT
  client_id,
  SUM(CASE WHEN status = 'ativo' THEN total_value ELSE 0 END) as active_revenue,
  COUNT(*) as total_contracts,
  DATE_TRUNC('day', NOW()) as report_date
FROM contracts
WHERE is_deleted = false AND created_at >= NOW() - INTERVAL '365 days'
GROUP BY client_id;

-- View para resumo de leads
CREATE OR REPLACE VIEW v_leads_summary AS
SELECT
  stage,
  COUNT(*) as stage_count,
  ROUND(AVG(estimated_value), 2) as avg_value,
  DATE_TRUNC('day', NOW()) as report_date
FROM leads
WHERE is_deleted = false AND created_at >= NOW() - INTERVAL '30 days'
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
-- considerar particionar processes por ano
-- CREATE TABLE processes_2025 PARTITION OF processes
--   FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
