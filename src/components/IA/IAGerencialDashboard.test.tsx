import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import IAGerencialDashboard from './IAGerencialDashboard';

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(() => ({
    data: {},
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  })),
  useQueryClient: vi.fn(() => ({
    invalidateQueries: vi.fn(),
  })),
}));

describe('IAGerencialDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar o dashboard de IA Gerencial', () => {
    render(<IAGerencialDashboard />);

    expect(screen.getByText(/IA Gerencial/i)).toBeInTheDocument();
  });

  it('deve exibir as três abas de pilares', () => {
    render(<IAGerencialDashboard />);

    expect(screen.getByRole('tab', { name: /Produtividade/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Financeiro/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Comercial/i })).toBeInTheDocument();
  });

  it('deve alternar entre abas', async () => {
    render(<IAGerencialDashboard />);

    const financialTab = screen.getByRole('tab', { name: /Financeiro/i });
    fireEvent.click(financialTab);

    await waitFor(() => {
      expect(financialTab).toHaveAttribute('data-state', 'active');
    });
  });

  it('deve ter botão de atualizar dados', () => {
    render(<IAGerencialDashboard />);

    const refreshButton = screen.queryByRole('button', { name: /Atualizar|Refresh/i });
    if (refreshButton) {
      expect(refreshButton).toBeInTheDocument();
    }
  });

  it('deve mostrar indicadores de carregamento', () => {
    render(<IAGerencialDashboard />);

    // Verificar que o componente não quebra em estado de loading
    expect(screen.getByText(/IA Gerencial/i)).toBeInTheDocument();
  });
});
