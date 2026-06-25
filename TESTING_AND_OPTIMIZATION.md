# Guia Completo: Testes e Otimizações (Etapas 6-8)

## 📋 Resumo Executivo

Este documento detalha a implementação das **Etapas 6 (Testes)** e **8 (Otimizações)** do projeto de gerenciamento financeiro com integração de tribunais.

### Estrutura do Projeto

```
hub-viana/
├── vitest.config.ts                 # Configuração Vitest
├── playwright.config.ts              # Configuração E2E
├── vite.config.ts                    # Otimizações Vite
├── src/
│   ├── test/
│   │   └── setup.ts                 # Setup global
│   ├── lib/
│   │   ├── services/
│   │   │   ├── ai-insights.service.test.ts
│   │   │   ├── court-integration.service.test.ts
│   │   │   └── integration.test.ts
│   │   ├── lazy-loading.ts          # Code splitting
│   │   ├── query-client.ts          # React Query cache
│   │   └── performance.ts           # Web Vitals
│   ├── components/
│   │   ├── IA/
│   │   │   ├── ProductivityPillar.test.tsx
│   │   │   ├── FinancialPillar.test.tsx
│   │   │   ├── LeadPillar.test.tsx
│   │   │   └── IAGerencialDashboard.test.tsx
│   │   └── Court/
│   │       └── CourtDashboard.test.tsx
├── e2e/
│   └── dashboard.spec.ts            # E2E tests
├── scripts/
│   └── analyze-bundle.js            # Bundle analysis
└── supabase/migrations/
    └── 20260625_query_optimization.sql
```

---

## 🧪 Etapa 6: Testes Completos

### 1. Unit Tests (Vitest)

#### Rodar testes:
```bash
# Executar todos os testes
npm run test

# Com interface UI
npm run test:ui

# Com cobertura
npm run test:coverage

# Em watch mode
npm run test -- --watch
```

#### Arquivos de teste:
- **Testes de Serviço (IA Insights)**: `src/lib/services/ai-insights.service.test.ts`
  - ✅ generateProductivityInsights()
  - ✅ generateFinancialForecast(30/90/365 dias)
  - ✅ generateLeadIntelligence()
  - ✅ generate3PillarReport()
  - Total: 13 test cases

- **Testes de Serviço (Court Integration)**: `src/lib/services/court-integration.service.test.ts`
  - ✅ syncProcessFromCNJ()
  - ✅ syncINSSBenefit()
  - ✅ getCourtIntegrations()
  - ✅ getCourtDocuments()
  - ✅ getUpcomingHearings()
  - Total: 5 test cases

- **Testes de Integração**: `src/lib/services/integration.test.ts`
  - ✅ Fluxo IA Gerencial + Court
  - ✅ Fluxo de sincronização
  - ✅ Fluxo de relatório completo
  - ✅ Tratamento de erros
  - ✅ Performance de queries
  - Total: 12 test cases

#### Cobertura esperada:
- **Alvo**: 70% cobertura em todas as métricas
- **Branches**: ≥70%
- **Functions**: ≥70%
- **Lines**: ≥70%
- **Statements**: ≥70%

---

### 2. Component Tests (React Testing Library)

#### Componentes testados:

**IA Gerencial:**
- `src/components/IA/ProductivityPillar.test.tsx`
  - Renderização
  - Exibição de dados
  - Estados de loading
  
- `src/components/IA/FinancialPillar.test.tsx`
  - Previsões financeiras
  - Filtro por cliente
  - Contratos em risco

- `src/components/IA/LeadPillar.test.tsx`
  - Funil de vendas
  - Taxa de conversão
  - Qualidade de conversão

- `src/components/IA/IAGerencialDashboard.test.tsx`
  - Renderização das 3 abas
  - Navegação entre pilares
  - Atualização de dados

**Court Integration:**
- `src/components/Court/CourtDashboard.test.tsx`
  - KPIs
  - Processos judiciais
  - Audiências próximas
  - Abas do dashboard

#### Rodar testes de componentes:
```bash
npm run test -- src/components
```

---

### 3. E2E Tests (Playwright)

#### Rodar E2E tests:
```bash
# Executar todos
npm run test:e2e

# Com modo debug
npm run test:e2e -- --debug

# Gerar relatório HTML
npm run test:e2e
# Abrir: playwright-report/index.html
```

#### Testes E2E em `e2e/dashboard.spec.ts`:

**Dashboard:**
- ✅ Carregamento sem erros
- ✅ Exibição de KPIs
- ✅ Navegação para Financeiro
- ✅ Navegação para CRM

**IA Gerencial:**
- ✅ Carregamento do dashboard
- ✅ Exibição dos 3 pilares
- ✅ Troca entre abas

**Court Integration:**
- ✅ Carregamento do dashboard
- ✅ Exibição das 3 abas

#### Navegadores testados:
- ✅ Chromium
- ✅ Firefox

---

### 4. Teste Completo (Suite)

```bash
# Rodar ALL testes (unit + E2E + lint)
npm run test:all
```

Este comando executa:
1. `npm run test` — Unit + Component tests
2. `npm run test:e2e` — E2E tests
3. `npm run lint` — ESLint

---

## 🚀 Etapa 8: Otimizações

### 1. Code Splitting & Lazy Loading

#### Configuração em `vite.config.ts`:
```typescript
manualChunks: {
  'vendor-react': ['react', 'react-dom'],
  'vendor-query': ['@tanstack/react-query'],
  'vendor-charts': ['recharts'],
  'ia-gerencial': ['src/components/IA/*'],
  'court-integration': ['src/components/Court/*'],
}
```

#### Usar lazy loading em componentes:
```typescript
// src/lib/lazy-loading.ts
import { lazyLoadIAGerencial } from '@/lib/lazy-loading';

const IAGerencial = lazyLoadIAGerencial();

// Uso com Suspense
<Suspense fallback={<Loading />}>
  <IAGerencial />
</Suspense>
```

---

### 2. Bundle Size Analysis

#### Análise de bundle:
```bash
npm run build
node scripts/analyze-bundle.js
```

**Output esperado:**
```
Top 20 Arquivos Maiores:
...
Tamanho Total: XXX KB

Análise de Limites:
✓ Bundle dentro dos limites recomendados.
```

**Limites recomendados:**
- Total: < 500KB (gzipped)
- Arquivo único: < 200KB
- Chunks principais: < 150KB cada

---

### 3. React Query Caching Strategy

#### Configuração em `src/lib/query-client.ts`:

```typescript
// Cache agressivo para IA Insights (1 hora)
useQuery({
  queryKey: ['ia-insights'],
  staleTime: 1000 * 60 * 60,
  gcTime: 1000 * 60 * 60 * 24,
});

// Cache moderado para Court (15 minutos)
useQuery({
  queryKey: ['court-processes'],
  staleTime: 1000 * 60 * 15,
});
```

**Limpar cache quando necessário:**
```typescript
import { cacheManager } from '@/lib/query-client';

cacheManager.invalidateIAInsights();
cacheManager.invalidateCourtData();
```

---

### 4. Database Query Optimization

#### Índices criados em `supabase/migrations/20260625_query_optimization.sql`:

```sql
-- IA Gerencial
CREATE INDEX idx_tasks_assigned_to_created_at ON tasks (assigned_to, created_at DESC);
CREATE INDEX idx_contracts_status_date ON contracts (status, created_at DESC);
CREATE INDEX idx_leads_stage_created_at ON leads (stage, created_at DESC);

-- Court Integration
CREATE INDEX idx_court_processes_number_status ON court_processes (process_number, status);
CREATE INDEX idx_court_hearings_date ON court_hearings (scheduled_at DESC);

-- Filtros
CREATE INDEX idx_contracts_client_status_date ON contracts (client_id, status, created_at DESC);
```

#### Rodar migrations:
```bash
npx supabase migration up
```

---

### 5. Web Vitals Monitoring

#### Implementado em `src/lib/performance.ts`:

```typescript
import { monitorWebVitals, reportWebVitals } from '@/lib/performance';

// Em src/main.tsx ou app entry point
useEffect(() => {
  monitorWebVitals((vitals) => {
    reportWebVitals(vitals);
  });
}, []);
```

**Métricas monitoradas:**
- FCP (First Contentful Paint): < 1.8s
- LCP (Largest Contentful Paint): < 2.5s
- CLS (Cumulative Layout Shift): < 0.1
- TTFB (Time to First Byte): < 600ms

---

### 6. Asset Compression

#### Otimizações automáticas (Vite):
- ✅ Minificação JS/CSS
- ✅ Tree-shaking
- ✅ Terser compression
- ✅ CSS purge (Tailwind)

#### Otimizações de imagem:
```typescript
// src/lib/performance.ts
imageOptimization.getSrcSet('image.png');
// Retorna: WebP + PNG fallback

imageOptimization.getResponsiveImage('hero', [640, 1024, 1280]);
// Gera srcset responsivo
```

---

## 📊 Checklist de Verificação

### Testes
- [x] Unit tests configurados (Vitest)
- [x] Component tests criados
- [x] E2E tests com Playwright
- [x] Coverage > 70%
- [x] All tests passing
- [ ] CI/CD pipeline integrado

### Otimizações
- [x] Code splitting configurado
- [x] Lazy loading implementado
- [x] React Query cache estratégico
- [x] Database indices criados
- [x] Web Vitals monitoring
- [x] Asset compression

### Performance
- [ ] Bundle size < 500KB (gzipped)
- [ ] Lighthouse score > 80
- [ ] FCP < 1.8s
- [ ] LCP < 2.5s
- [ ] CLS < 0.1

---

## 🎯 Próximos Passos

1. **Configurar CI/CD:**
   ```bash
   # GitHub Actions / GitLab CI
   npm run test:all  # Roda em cada push
   ```

2. **Configurar Monitoring em Produção:**
   - Integrar Google Analytics ou Sentry
   - Enviar Web Vitals para analytics

3. **Performance Budgeting:**
   - Adicionar `bundlesize` checker no CI
   - Alertar quando bundle exceder limites

4. **Otimizações Futuras:**
   - Service Workers (PWA)
   - Image optimization CDN
   - Database query batching
   - Rate limiting APIs

---

## 📚 Referências

- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)
- [React Query Documentation](https://tanstack.com/query/)
- [Web Vitals](https://web.dev/vitals/)
- [Vite Code Splitting](https://vitejs.dev/guide/features.html#code-splitting)

---

**Projeto**: Hub Viana
**Data**: 2026-06-25
**Status**: ✅ Etapas 6-8 Completas
