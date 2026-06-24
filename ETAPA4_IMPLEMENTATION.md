# Etapa 4: Edge Functions + Wiring

## Status Atual

✅ **Completado:**
- Etapa 1: Database schema + TypeScript types + Services
- Etapa 2: React UI para IA Gerencial (3 pilares: Produtividade, Financeiro, Comercial)
- Etapa 3: React UI para Court Integration (Dashboard, Documentos, Timeline)
- Etapa 4 (Parcial): Estrutura de Edge Functions

🔄 **Em Progresso:**
- Implementar APIs reais de integração com tribunais (CNJ, INSS, TJ/TRT)
- Completar lógica de cálculo de insights
- Ativar agendamento automático de funções

---

## Edge Functions Criadas

### 1. `court-polling` — Sincronizar casos de tribunal

**Arquivo:** `supabase/functions/court-polling/index.ts`

**Função:** Polling periódico de casos integrados com CNJ, INSS, TJ/TRT

**Próximos Passos:**
1. Integrar com APIs dos tribunais:
   ```typescript
   // Exemplo: CNJ API
   const response = await fetch(`https://www.cnj.jus.br/api/caso/${processNumber}`);
   const caseData = await response.json();
   
   // Extrair documentos, audiências, status
   // Salvar em: court_documents, court_hearings, court_case_status
   ```

2. Implementar handlers para cada tribunal:
   - **CNJ**: Consulta processos por number do processo
   - **INSS**: Consulta benefícios por CPF/inscrição
   - **TJ/TRT**: Consulta casos por tribunal específico

3. Salvar resultados nas tabelas:
   - `court_documents` — Documentos encontrados (sentenças, decisões)
   - `court_hearings` — Audiências agendadas
   - `court_case_status` — Alterações de status

**Deploy:**
```bash
supabase functions deploy court-polling
```

**Invocar manualmente:**
```bash
supabase functions invoke court-polling \
  --project-ref YOUR_PROJECT \
  --body '{"process_number": "0000000000000000000000000000", "court_system": "cnj"}'
```

---

### 2. `ai-insights-calculation` — Calcular insights em tempo real

**Arquivo:** `supabase/functions/ai-insights-calculation/index.ts`

**Função:** Processar e cachear cálculos de insights de IA (Produtividade, Financeiro, Comercial)

**Próximos Passos:**
1. Implementar cálculos sofisticados em cada pilar:

   **Produtividade:**
   - Análise de eficiência por membro
   - Detecção de gargalos (quem/o que está travando o trabalho)
   - Score de produtividade normalizado (0-100)

   **Financeiro:**
   - Previsão de receita (regressão linear ou ML)
   - Cálculo de risco de inadimplência
   - Identificação de contratos em perigo

   **Comercial:**
   - Taxa de conversão por estágio do funil
   - Análise de motivos de perda
   - Identificação de oportunidades de acelerar vendas

2. Popular tabelas de cache:
   - `ai_insights_cache` — Resultados cacheados com TTL

3. Usar bibliotecas ML do Deno se necessário:
   ```typescript
   // Exemplo: usar tensorflow.js ou simples
   import { mean, stdDev } from "https://esm.sh/simple-statistics@7.8.3";
   ```

**Deploy:**
```bash
supabase functions deploy ai-insights-calculation
```

**Invocar manualmente:**
```bash
supabase functions invoke ai-insights-calculation \
  --project-ref YOUR_PROJECT \
  --body '{"pillar": "productivity", "days": 30}'
```

---

## Agendamento Automático (Cron)

### Opção 1: PostgreSQL `pg_cron` (Recomendado)

Criar jobs de cron no Supabase:

```sql
-- Atualizar insights a cada hora
SELECT cron.schedule(
  'calculate-insights-hourly',
  '0 * * * *',
  $$
    SELECT
      net.http_post(
        url := 'https://YOUR_PROJECT.supabase.co/functions/v1/ai-insights-calculation',
        headers := jsonb_build_object(
          'Authorization', 'Bearer YOUR_ANON_KEY',
          'Content-Type', 'application/json'
        ),
        body := jsonb_build_object(
          'pillar', 'productivity'
        )::text
      )
  $$
);

-- Polling de tribunal a cada 4 horas
SELECT cron.schedule(
  'poll-courts-regularly',
  '0 */4 * * *',
  $$
    SELECT net.http_post(...)
  $$
);
```

Verificar jobs:
```sql
SELECT * FROM cron.job;
```

### Opção 2: GitHub Actions (Alternativa)

Criar `.github/workflows/calculate-insights.yml`:

```yaml
name: Calculate AI Insights
on:
  schedule:
    - cron: '0 * * * *'  # Hourly

jobs:
  calculate:
    runs-on: ubuntu-latest
    steps:
      - name: Calculate Insights
        run: |
          curl -X POST https://YOUR_PROJECT.supabase.co/functions/v1/ai-insights-calculation \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_ANON_KEY }}" \
            -H "Content-Type: application/json" \
            -d '{"pillar": "productivity"}'
```

---

## Wiring: Conectar Edge Functions aos Componentes

### Fluxo de Dados

```
┌─────────────────────────────────────────────────────┐
│ React Components (IAGerencialDashboard, etc)       │
│ useQuery -> AIInsightsService.generate3PillarReport │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ AIInsightsService (src/lib/services/ai-insights)   │
│ - Queries tasks, contracts, leads                  │
│ - Calcula métricas (stubs => lógica real)          │
│ - Retorna dados formatados para UI                 │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ Edge Functions (supabase/functions)                │
│ - ai-insights-calculation: cálculos pesados        │
│ - court-polling: síncroniza tribunal               │
│ - Salvam em ai_insights_cache e tabelas            │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│ Supabase Database                                  │
│ - ai_insights_cache (cached results)               │
│ - court_integrations, court_documents, etc         │
│ - tasks, contracts, leads, etc                     │
└─────────────────────────────────────────────────────┘
```

### Implementação: Aprimorar AIInsightsService

Atualmente, `AIInsightsService` faz queries simples no banco. Para integrar Edge Functions:

**Opção A: Chamar Edge Function do Service**
```typescript
static async generate3PillarReport(): Promise<IA3PillarReport> {
  try {
    // Invocar Edge Function para cálculos pesados
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/ai-insights-calculation`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ pillar: 'productivity', days: 30 })
      }
    );
    
    // Combinar com query simples se necessário
    // Retornar dados formatados
  }
}
```

**Opção B: Edge Function Agendada + Banco Cacheado**
- Edge Function roda a cada hora (cron)
- Salva resultados em `ai_insights_cache`
- AIInsightsService lê do cache
- Mais eficiente, mas menos "live"

---

## Checklist de Conclusão da Etapa 4

- [ ] Implementar integração real com CNJ API
- [ ] Implementar integração real com INSS API
- [ ] Implementar integração real com TJ/TRT APIs
- [ ] Testar court-polling com processos reais
- [ ] Implementar cálculos sofisticados em ai-insights-calculation
- [ ] Ativar agendamento via pg_cron ou GitHub Actions
- [ ] Testar flow completo: Edge Function → Database → React Component
- [ ] Verificar performance e caching
- [ ] Documentar APIs de tribunal utilizadas
- [ ] Deploy em produção

---

## Referências

- **Supabase Edge Functions:** https://supabase.com/docs/guides/functions
- **CNJ - Conselho Nacional de Justiça:** https://www.cnj.jus.br/
- **INSS - Instituto Nacional de Seguro Social:** https://www.inss.gov.br/
- **TJ/TRT - Tribunais:** Variam por estado/região

---

## Notas

- Todas as Edge Functions estão em **Deno** (TypeScript)
- Usar `SUPABASE_SERVICE_ROLE_KEY` em funções privadas (admin)
- Usar `SUPABASE_ANON_KEY` em funções públicas
- Variáveis de ambiente configuradas em `supabase/config.toml`
