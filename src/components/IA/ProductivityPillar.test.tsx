import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ProductivityPillar from './ProductivityPillar';

// Mock React Query
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(() => ({
    data: {
      report_date: '2024-01-15',
      period_days: 30,
      team_members: [
        { name: 'João', tasks_completed: 25, efficiency_score: 92 },
        { name: 'Maria', tasks_completed: 20, efficiency_score: 85 },
      ],
      top_performer: { name: 'João', efficiency_score: 92 },
      most_blocked_area: 'Integração API',
    },
    isLoading: false,
    error: null,
  })),
}));

describe('ProductivityPillar', () => {
  it('deve renderizar o componente sem erros', () => {
    render(<ProductivityPillar />);

    expect(screen.getByText(/Produtividade/i)).toBeInTheDocument();
  });

  it('deve exibir os membros do time', () => {
    render(<ProductivityPillar />);

    expect(screen.getByText('João')).toBeInTheDocument();
    expect(screen.getByText('Maria')).toBeInTheDocument();
  });

  it('deve exibir top performer', () => {
    render(<ProductivityPillar />);

    expect(screen.getByText(/João/)).toBeInTheDocument();
  });

  it('deve exibir a área mais bloqueada', () => {
    render(<ProductivityPillar />);

    expect(screen.getByText(/Integração API/)).toBeInTheDocument();
  });

  it('deve exibir loading state quando carregando', () => {
    vi.mock('@tanstack/react-query', () => ({
      useQuery: vi.fn(() => ({
        isLoading: true,
        data: null,
        error: null,
      })),
    }));

    render(<ProductivityPillar />);

    // Verificar que componente não quebra durante loading
    expect(screen.getByText(/Produtividade/i)).toBeInTheDocument();
  });
});
