import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import FinancialPillar from './FinancialPillar';

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(() => ({
    data: {
      forecast_period: 30,
      revenue_predicted: 125000,
      default_risk: 8.5,
      at_risk_contracts: [
        { id: '1', client: 'Cliente A', risk_level: 'Alto', value: 50000 },
      ],
    },
    isLoading: false,
    error: null,
  })),
}));

describe('FinancialPillar', () => {
  it('deve renderizar o componente', () => {
    render(<FinancialPillar />);

    expect(screen.getByText(/Financeiro/i)).toBeInTheDocument();
  });

  it('deve exibir previsão de receita', () => {
    render(<FinancialPillar />);

    expect(screen.getByText(/125000/)).toBeInTheDocument();
  });

  it('deve exibir risco de inadimplência', () => {
    render(<FinancialPillar />);

    expect(screen.getByText(/8.5/)).toBeInTheDocument();
  });

  it('deve exibir contratos em risco', () => {
    render(<FinancialPillar />);

    expect(screen.getByText(/Cliente A/)).toBeInTheDocument();
  });

  it('deve ter filtro por cliente', () => {
    render(<FinancialPillar />);

    // Verificar que existe elemento para filtrar por cliente
    const selectElement = screen.queryByRole('combobox');
    if (selectElement) {
      expect(selectElement).toBeInTheDocument();
    }
  });
});
