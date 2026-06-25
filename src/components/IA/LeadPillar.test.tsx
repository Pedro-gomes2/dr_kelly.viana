import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import LeadPillar from './LeadPillar';

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(() => ({
    data: {
      report_date: '2024-01-15',
      funnel: [
        { stage: 'Prospecção', count: 120, percentage: 100 },
        { stage: 'Qualificação', count: 90, percentage: 75 },
        { stage: 'Proposta', count: 45, percentage: 50 },
        { stage: 'Fechamento', count: 18, percentage: 20 },
      ],
      overall_conversion_rate: 15,
      conversion_quality: 'Excelente',
    },
    isLoading: false,
    error: null,
  })),
}));

describe('LeadPillar', () => {
  it('deve renderizar o componente', () => {
    render(<LeadPillar />);

    expect(screen.getByText(/Comercial|Leads/i)).toBeInTheDocument();
  });

  it('deve exibir funil de vendas', () => {
    render(<LeadPillar />);

    expect(screen.getByText(/Prospecção/)).toBeInTheDocument();
    expect(screen.getByText(/Qualificação/)).toBeInTheDocument();
    expect(screen.getByText(/Proposta/)).toBeInTheDocument();
    expect(screen.getByText(/Fechamento/)).toBeInTheDocument();
  });

  it('deve exibir taxa de conversão', () => {
    render(<LeadPillar />);

    expect(screen.getByText(/15/)).toBeInTheDocument();
  });

  it('deve exibir qualidade de conversão', () => {
    render(<LeadPillar />);

    expect(screen.getByText(/Excelente/)).toBeInTheDocument();
  });

  it('deve exibir números do funil', () => {
    render(<LeadPillar />);

    expect(screen.getByText(/120|90|45|18/)).toBeInTheDocument();
  });
});
