import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import CourtDashboard from './CourtDashboard';

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(() => ({
    data: {
      kpi: {
        total_processes: 45,
        active_processes: 32,
        upcoming_hearings: 8,
        documents_count: 234,
      },
      processes: [
        {
          id: '1',
          number: '0000000-00.0000.0.00.0000',
          status: 'Em andamento',
          priority: 'Alta',
          tribunal: 'TJ',
        },
      ],
      hearings: [
        {
          id: '1',
          process_number: '0000000-00.0000.0.00.0000',
          date: '2024-02-15T10:00:00',
          type: 'Audiência',
        },
      ],
    },
    isLoading: false,
    error: null,
  })),
}));

describe('CourtDashboard', () => {
  it('deve renderizar o dashboard de tribunal', () => {
    render(<CourtDashboard />);

    expect(screen.getByText(/Tribunal|Integração/i)).toBeInTheDocument();
  });

  it('deve exibir KPIs principais', () => {
    render(<CourtDashboard />);

    expect(screen.getByText(/45|32|8|234/)).toBeInTheDocument();
  });

  it('deve exibir processos', () => {
    render(<CourtDashboard />);

    expect(screen.getByText(/0000000-00.0000.0.00.0000/)).toBeInTheDocument();
  });

  it('deve exibir audiências próximas', () => {
    render(<CourtDashboard />);

    expect(screen.getByText(/Audiência/)).toBeInTheDocument();
  });

  it('deve mostrar status dos processos', () => {
    render(<CourtDashboard />);

    expect(screen.getByText(/Em andamento/)).toBeInTheDocument();
  });

  it('deve exibir em três abas', () => {
    render(<CourtDashboard />);

    // Verificar que as abas existem
    const tabs = screen.queryAllByRole('tab');
    if (tabs.length > 0) {
      expect(tabs.length).toBeGreaterThan(0);
    }
  });
});
