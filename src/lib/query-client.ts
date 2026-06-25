import { QueryClient } from '@tanstack/react-query';

/**
 * Configuração otimizada do QueryClient com estratégias de cache
 */

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Tempos de cache por tipo de dados
      staleTime: {
        // IA Insights - cache agressivo (1 hora)
        'ia-insights': 1000 * 60 * 60,
        // Court data - cache moderado (15 minutos)
        'court-processes': 1000 * 60 * 15,
        'court-hearings': 1000 * 60 * 15,
        // User data - cache conservador (5 minutos)
        'user-profile': 1000 * 60 * 5,
      } as any,

      // Configuração padrão
      staleTime: 1000 * 60 * 5, // 5 minutos padrão
      gcTime: 1000 * 60 * 60 * 24, // 24 horas
      retry: 2,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

      // Refetch strategy
      refetchOnWindowFocus: 'stale', // Refetch apenas se stale
      refetchOnReconnect: 'stale', // Refetch ao reconectar
      refetchOnMount: 'stale', // Refetch ao montar novo componente
    },
    mutations: {
      retry: 1,
      retryDelay: 1000,
    },
  },
});

/**
 * Funções utilitárias para gerenciar cache
 */
export const cacheManager = {
  // Invalidar cache de IA Insights
  invalidateIAInsights: () => {
    queryClient.invalidateQueries({ queryKey: ['ia-insights'] });
  },

  // Invalidar cache de Court Integration
  invalidateCourtData: () => {
    queryClient.invalidateQueries({ queryKey: ['court-processes'] });
    queryClient.invalidateQueries({ queryKey: ['court-hearings'] });
    queryClient.invalidateQueries({ queryKey: ['court-documents'] });
  },

  // Prefetch dados críticos (para melhorar UX)
  prefetchCriticalData: async () => {
    await queryClient.prefetchQuery({
      queryKey: ['ia-insights', '3-pillar-report'],
      staleTime: 1000 * 60 * 60,
    });
  },

  // Limpar todo o cache (logout)
  clearAllCache: () => {
    queryClient.clear();
  },

  // Desabilitar queries temporariamente (offline mode)
  setEnabled: (enabled: boolean) => {
    queryClient.setDefaultOptions({
      queries: {
        enabled,
      },
    });
  },
};

/**
 * Configuração de persistência de cache (localStorage)
 */
export const setupPersistentCache = () => {
  // Salvar queries importantes em localStorage
  queryClient.getQueryCache().subscribe((event) => {
    if (
      event.type === 'updated' &&
      event.query.queryKey[0] === 'ia-insights'
    ) {
      try {
        localStorage.setItem(
          'cached-ia-insights',
          JSON.stringify(event.query.state.data),
        );
      } catch (e) {
        console.warn('Erro ao persistir cache:', e);
      }
    }
  });
};
