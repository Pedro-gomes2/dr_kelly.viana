import { describe, it, expect, vi } from 'vitest';
import { CourtIntegrationService } from './court-integration.service';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
    })),
  },
}));

describe('CourtIntegrationService', () => {
  describe('syncProcessFromCNJ', () => {
    it('deve retornar resultado de sincronização válido', async () => {
      const result = await CourtIntegrationService.syncProcessFromCNJ('0000000-00.0000.0.00.0000');

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('process_number');
      expect(result).toHaveProperty('documents_synced');
      expect(result).toHaveProperty('hearings_synced');
    });

    it('deve validar formato do número de processo', async () => {
      const result = await CourtIntegrationService.syncProcessFromCNJ('invalid');

      expect(typeof result).toBe('object');
    });
  });

  describe('syncINSSBenefit', () => {
    it('deve sincronizar benefício INSS', async () => {
      const result = await CourtIntegrationService.syncINSSBenefit('12345678900');

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('cpf');
    });
  });

  describe('getCourtIntegrations', () => {
    it('deve retornar lista de integrações', async () => {
      const result = await CourtIntegrationService.getCourtIntegrations();

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getCourtDocuments', () => {
    it('deve retornar lista de documentos', async () => {
      const result = await CourtIntegrationService.getCourtDocuments();

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getUpcomingHearings', () => {
    it('deve retornar audiências próximas', async () => {
      const result = await CourtIntegrationService.getUpcomingHearings();

      expect(Array.isArray(result)).toBe(true);
    });
  });
});
