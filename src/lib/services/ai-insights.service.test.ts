import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AIInsightsService } from './ai-insights.service';

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
    })),
  },
}));

describe('AIInsightsService', () => {
  describe('generateProductivityInsights', () => {
    it('deve retornar relatório de produtividade com estrutura correta', async () => {
      const result = await AIInsightsService.generateProductivityInsights();

      expect(result).toHaveProperty('report_date');
      expect(result).toHaveProperty('period_days');
      expect(result).toHaveProperty('team_members');
      expect(result).toHaveProperty('top_performer');
      expect(result).toHaveProperty('most_blocked_area');
    });

    it('deve ter estrutura válida de retorno', async () => {
      const result = await AIInsightsService.generateProductivityInsights();

      expect(Array.isArray(result.team_members)).toBe(true);
      expect(typeof result.period_days).toBe('number');
      expect(result.period_days).toBe(30);
    });
  });

  describe('generateFinancialForecast', () => {
    it('deve gerar previsão para 30 dias', async () => {
      const result = await AIInsightsService.generateFinancialForecast(30);

      expect(result).toHaveProperty('forecast_period', 30);
      expect(result).toHaveProperty('revenue_predicted');
      expect(result).toHaveProperty('default_risk');
      expect(result).toHaveProperty('at_risk_contracts');
    });

    it('deve gerar previsão para 90 dias', async () => {
      const result = await AIInsightsService.generateFinancialForecast(90);

      expect(result.forecast_period).toBe(90);
      expect(typeof result.revenue_predicted).toBe('number');
    });

    it('deve gerar previsão para 365 dias', async () => {
      const result = await AIInsightsService.generateFinancialForecast(365);

      expect(result.forecast_period).toBe(365);
    });
  });

  describe('generateLeadIntelligence', () => {
    it('deve retornar relatório de leads com estrutura correta', async () => {
      const result = await AIInsightsService.generateLeadIntelligence();

      expect(result).toHaveProperty('report_date');
      expect(result).toHaveProperty('funnel');
      expect(result).toHaveProperty('overall_conversion_rate');
      expect(result).toHaveProperty('conversion_quality');
    });

    it('deve ter funnel com estrutura válida', async () => {
      const result = await AIInsightsService.generateLeadIntelligence();

      expect(Array.isArray(result.funnel)).toBe(true);
    });
  });

  describe('generate3PillarReport', () => {
    it('deve gerar relatório 3-pilares completo', async () => {
      const result = await AIInsightsService.generate3PillarReport();

      expect(result).toHaveProperty('report_date');
      expect(result).toHaveProperty('productivity');
      expect(result).toHaveProperty('financial');
      expect(result).toHaveProperty('leads');
      expect(result).toHaveProperty('executive_summary');
    });

    it('deve ter resumo executivo com status válido', async () => {
      const result = await AIInsightsService.generate3PillarReport();
      const validStatus = ['excellent', 'good', 'needs_attention', 'critical'];

      expect(validStatus).toContain(result.executive_summary.status);
    });

    it('deve ter métricas-chave no resumo', async () => {
      const result = await AIInsightsService.generate3PillarReport();

      expect(Array.isArray(result.executive_summary.key_metrics)).toBe(true);
      expect(result.executive_summary.key_metrics.length).toBeGreaterThan(0);
    });
  });
});
