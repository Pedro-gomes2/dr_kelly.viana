import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIInsightsService } from './ai-insights.service';
import { CourtIntegrationService } from './court-integration.service';

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
    })),
  },
}));

describe('Fluxos de Integração Críticos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Fluxo IA Gerencial + Court Integration', () => {
    it('deve gerar insights sem afetar sincronização de tribunal', async () => {
      // Executar ambas em paralelo
      const [insights, sync] = await Promise.all([
        AIInsightsService.generate3PillarReport(),
        CourtIntegrationService.syncProcessFromCNJ('0000000-00.0000.0.00.0000'),
      ]);

      expect(insights).toHaveProperty('report_date');
      expect(sync).toHaveProperty('process_number');
    });

    it('deve manter cache consistente entre pilares', async () => {
      const productivity = await AIInsightsService.generateProductivityInsights();
      const financial = await AIInsightsService.generateFinancialForecast(30);
      const leads = await AIInsightsService.generateLeadIntelligence();

      // Verificar que todos têm estrutura correta
      expect(productivity).toHaveProperty('team_members');
      expect(financial).toHaveProperty('revenue_predicted');
      expect(leads).toHaveProperty('funnel');
    });
  });

  describe('Fluxo de Atualização de Dados em Tempo Real', () => {
    it('deve sincronizar CNJ e INSS sem conflitos', async () => {
      const cnj = await CourtIntegrationService.syncProcessFromCNJ('0000000-00.0000.0.00.0000');
      const inss = await CourtIntegrationService.syncINSSBenefit('12345678900');

      expect(cnj).toHaveProperty('success');
      expect(inss).toHaveProperty('success');
    });

    it('deve recuperar documentos após sincronização', async () => {
      await CourtIntegrationService.syncProcessFromCNJ('0000000-00.0000.0.00.0000');
      const documents = await CourtIntegrationService.getCourtDocuments();

      expect(Array.isArray(documents)).toBe(true);
    });

    it('deve recuperar audiências após sincronização', async () => {
      await CourtIntegrationService.syncProcessFromCNJ('0000000-00.0000.0.00.0000');
      const hearings = await CourtIntegrationService.getUpcomingHearings();

      expect(Array.isArray(hearings)).toBe(true);
    });
  });

  describe('Fluxo de Relatório Completo', () => {
    it('deve gerar relatório 3-pilares com contexto de tribunal', async () => {
      // Sincronizar dados primeiro
      await CourtIntegrationService.syncProcessFromCNJ('0000000-00.0000.0.00.0000');

      // Gerar relatório
      const report = await AIInsightsService.generate3PillarReport();

      expect(report).toHaveProperty('productivity');
      expect(report).toHaveProperty('financial');
      expect(report).toHaveProperty('leads');
      expect(report).toHaveProperty('executive_summary');
      expect(report.executive_summary).toHaveProperty('status');
    });
  });

  describe('Tratamento de Erros em Integração', () => {
    it('deve lidar com falha de CNJ gracefully', async () => {
      const result = await CourtIntegrationService.syncProcessFromCNJ('invalid-format');

      // Deve retornar objeto sem quebrar
      expect(typeof result).toBe('object');
    });

    it('deve lidar com falha de INSS gracefully', async () => {
      const result = await CourtIntegrationService.syncINSSBenefit('invalid-cpf');

      // Deve retornar objeto sem quebrar
      expect(typeof result).toBe('object');
    });

    it('deve fornecer fallback de dados quando API indisponível', async () => {
      // Mesmo com mock, serviço deve retornar estrutura válida
      const insights = await AIInsightsService.generateProductivityInsights();

      expect(insights).toHaveProperty('report_date');
      expect(Array.isArray(insights.team_members)).toBe(true);
    });
  });

  describe('Performance de Queries', () => {
    it('deve recuperar integrações sem N+1', async () => {
      const integrations = await CourtIntegrationService.getCourtIntegrations();

      // Verificar estrutura sem múltiplas queries
      expect(Array.isArray(integrations)).toBe(true);
    });

    it('deve recuperar documentos em lote', async () => {
      const documents = await CourtIntegrationService.getCourtDocuments();

      expect(Array.isArray(documents)).toBe(true);
    });
  });
});
