# 💰 Sistema Financeiro Avançado - Documentação Completa

## 📋 Visão Geral

Implementei um **sistema financeiro completo e integrado** para gerenciar:
- Contratos parcelados
- Parcelas com status (paga, pendente, atrasada)
- Fluxo de caixa em tempo real
- Juros e multa automáticos
- Notificações de vencimento
- Histórico de auditoria
- Exportação de relatórios
- Dashboard global de caixa

---

## 🎯 Exemplos Práticos

### Exemplo 1: Cliente com Contrato Parcelado

**Cenário:**
- Cliente: "João Silva"
- Contrato: R$ 10.000 parcelado em 5 vezes
- Parcelas: R$ 2.000 cada (vencimento mensal)

**O que acontece:**

1️⃣ **Primeiro Pagamento (01/07)** - Cliente paga R$ 2.000
```
┌─ Parcela #1: R$ 2.000 ✅ PAGA (01/07/2024)
├─ Parcela #2: R$ 2.000 ⏳ PENDENTE (vence 01/08)
├─ Parcela #3: R$ 2.000 ⏳ PENDENTE (vence 01/09)
├─ Parcela #4: R$ 2.000 ⏳ PENDENTE (vence 01/10)
└─ Parcela #5: R$ 2.000 ⏳ PENDENTE (vence 01/11)

CAIXA DO CLIENTE:
├─ Recebido: R$ 2.000 (20% ✓)
├─ Pendente: R$ 8.000 (80% ⏳)
└─ Atrasado: R$ 0
```

2️⃣ **Segundo Pagamento (01/08)** - Cliente paga R$ 2.000
```
CAIXA DO CLIENTE:
├─ Recebido: R$ 4.000 (40% ✓)
├─ Pendente: R$ 6.000 (60% ⏳)
└─ Atrasado: R$ 0
```

3️⃣ **Parcela Atrasada (10/09)** - Não pagou no dia 01/09
```
Parcela #3: R$ 2.000 ⚠️ ATRASADA (9 dias de atraso)

CÁLCULOS AUTOMÁTICOS (taxa: 1% a.m., multa: 2%):
├─ Valor Original: R$ 2.000,00
├─ Multa (2%): +R$ 40,00
├─ Juros (1% x 9 dias): +R$ 6,00
└─ TOTAL A PAGAR: R$ 2.046,00

CAIXA DO CLIENTE:
├─ Recebido: R$ 4.000 (33%)
├─ Pendente: R$ 4.000 (33%)
└─ Atrasado: R$ 2.046,00 (34% ⚠️)
```

4️⃣ **Dashboard Global** - Vê todos os clientes agregados:
```
RESUMO GLOBAL:
├─ Total em Contratos: R$ 500.000
├─ Recebido até agora: R$ 250.000 (50%)
├─ Pendente: R$ 200.000 (40%)
└─ Atrasado: R$ 50.000 (10% 🚨)

TOP 5 CLIENTES (por volume):
1. João Silva ............ R$ 10.000 (40% recebido)
2. Maria Santos ......... R$ 15.000 (80% recebido)
3. Pedro Oliveira ....... R$ 12.000 (50% recebido)
...
```

---

## 🎨 Componentes Implementados

### 1. **OverdueNotification** 
📍 Localização: `src/components/OverdueNotification.tsx`

Exibe notificação visual de parcelas próximas ao vencimento (próximos 5 dias ou atrasadas até 30 dias).

**Recursos:**
- ✅ Mostra quantos dias até vencer
- ✅ Alerta para vencimento hoje
- ✅ Destaca parcelas atrasadas
- ✅ Atualização em tempo real

**Quando aparece:**
- No topo da Aba Financeiro
- Se houver parcelas com vencimento próximo

---

### 2. **ExportFinancialReport**
📍 Localização: `src/components/ExportFinancialReport.tsx`

Exporta relatórios em 3 formatos:

**Formatos Disponíveis:**
- 📄 **CSV** - Importar no Excel
- 🌐 **HTML** - Visualizar e imprimir
- 📦 **JSON** - Integração com sistemas

**Dados Exportados:**
- Contrato, Parcela, Valor, Vencimento
- Status, Data de Pagamento
- Resumo total (pago, pendente, atrasado)

---

### 3. **CashFlowChart**
📍 Localização: `src/components/CashFlowChart.tsx`

Gráfico visual do fluxo de caixa mensal.

**Exibe:**
- 📊 Parcelas pagas (verde)
- ⏳ Parcelas pendentes (amarelo)
- ⚠️ Parcelas atrasadas (vermelho)
- 📈 Tendências de pagamento

---

### 4. **InterestAndFineCalculator**
📍 Localização: `src/components/InterestAndFineCalculator.tsx`

Calcula e aplica juros e multa para parcelas atrasadas.

**Funcionalidades:**
- ⚙️ Taxa de juros personalizável (% ao mês)
- 💥 Multa por atraso personalizável (%)
- 🧮 Cálculos automáticos por dia de atraso
- ✅ Aplicar juros em um clique

**Exemplo de Cálculo:**
```
Parcela atrasada há 30 dias: R$ 1.000,00
Taxa de juros: 1% ao mês
Multa: 2%

Cálculo:
├─ Multa: R$ 1.000 × 2% = R$ 20,00
├─ Juros: R$ 1.000 × 1% × (30÷30) = R$ 10,00
└─ Total: R$ 1.030,00
```

---

### 5. **InstallmentAuditLog**
📍 Localização: `src/components/InstallmentAuditLog.tsx`

Rastreamento completo de quem alterou o status de cada parcela.

**Registra:**
- 👤 Quem alterou (usuário)
- 📅 Quando alterou (data e hora)
- 🔄 Qual foi a mudança (de/para)
- 💰 Valor da parcela
- 📝 Tipo de ação (criação, edição, etc)

**Exemplo:**
```
[14:30] João Silva alterou Parcela #2 de PENDENTE → PAGA
[14:25] Sistema marcou Parcela #3 como ATRASADA
[14:20] Maria Santos criou Parcela #1
```

---

### 6. **GlobalCashDashboard**
📍 Localização: `src/components/GlobalCashDashboard.tsx`

Dashboard agregado de todos os clientes.

**KPIs Globais:**
- 💵 Valor total em contratos
- ✅ Total recebido (e %)
- ⏳ A receber
- 🚨 Atrasado

**Tabela de Clientes:**
- Top 10 clientes por volume
- Valor contratado
- Recebido, Pendente, Atrasado
- Percentual de progresso

**Gráfico de Tendência:**
- Últimos 12 meses
- Receitas vs. Pendências
- Visualizar padrões sazonais

---

## 🔄 Integração com Regra Mestra

Quando marca uma parcela como paga:

```
1. Usuário clica "Marcar como Paga" ✅
   ↓
2. Status atualizado para "paga" + data de pagamento
   ↓
3. Trigger SQL: `tg_log_installment_changes` ⚙️
   ├─ Cria registro em audit_logs
   ├─ Quem: user_id do usuário
   ├─ Quando: current_timestamp
   └─ O quê: old_values vs. new_values
   ↓
4. Trigger SQL: `tg_sync_process_events` 📅
   └─ Atualiza agenda se processo relacionado
   ↓
5. React Query: invalidateQueries 🔄
   ├─ Atualiza lista de parcelas
   ├─ Recalcula caixa
   ├─ Recarrega gráficos
   └─ Mostra toast de sucesso
   ↓
6. Resultado Final 📊
   ├─ Dashboard atualizado em tempo real
   ├─ Histórico gravado permanentemente
   ├─ Global dashboard também atualizado
   └─ Notificações recalculadas
```

---

## 📊 Fluxo de Uso Prático

### Cenário 1: Registrar Pagamento de Parcela

```
1. Acesse Cliente → Aba Financeiro
2. Localize a parcela pendente na tabela
3. Clique [Marcar como Paga]
4. ✅ Status muda para PAGO em tempo real
5. 📊 Todos os gráficos e resumos atualizam automaticamente
6. 📝 Histórico de mudanças gravado automaticamente
```

### Cenário 2: Aplicar Juros e Multa

```
1. Na Aba Financeiro, procure "Juros e Multa por Atraso"
2. Configure taxas (ex: 1% juros, 2% multa)
3. Sistema calcula automaticamente para cada parcela atrasada
4. Revise os valores calculados
5. Clique [Aplicar] na parcela desejada
6. ✅ Juros/multa são registrados
7. 📊 Valor total a cobrar atualizado
```

### Cenário 3: Exportar Relatório

```
1. Na Aba Financeiro, clique nos botões de exportação
2. Escolha o formato:
   - CSV: Para abrir no Excel
   - HTML: Para imprimir ou visualizar
   - JSON: Para integração com sistema externo
3. ✅ Arquivo baixado automaticamente
4. 📄 Relatório gerado com data/hora
```

### Cenário 4: Ver Dashboard Global

```
1. Acesse o Dashboard de Caixa Global
   (será adicionado um link no menu principal)
2. Veja resumo de todos os clientes
3. Identifique top clientes por volume
4. Analise tendências dos últimos 12 meses
5. Visualize clientes com maior atraso
```

---

## 🔔 Notificações Automáticas

### Configuração Padrão

```
Próximos 5 dias: ⏰ Aviso preventivo
No vencimento: 📌 Atenção imediata
D+5: ⚠️ Atraso começando
D+30: 🚨 Crítico
```

### Como Funciona

1. Sistema verifica diariamente todas as parcelas
2. Marca com status "atrasada" após vencimento
3. Exibe notificação na Aba Financeiro
4. Registra em audit log
5. Inclui no Dashboard Global

---

## 💾 Estrutura de Banco de Dados

### Tabelas Utilizadas

```sql
-- Parcelas (installments)
CREATE TABLE installments (
  id UUID PRIMARY KEY,
  contract_id UUID REFERENCES contracts,
  client_id UUID REFERENCES clients,
  installment_number INTEGER,
  amount DECIMAL,
  due_date TIMESTAMP,
  status VARCHAR (paga, pendente, atrasada),
  paid_at TIMESTAMP, -- Data efetiva de pagamento
  interest DECIMAL,   -- Juros aplicados
  fine DECIMAL,       -- Multa aplicada
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

-- Auditoria
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  table_name VARCHAR,
  action VARCHAR (INSERT, UPDATE, DELETE),
  old_values JSONB,   -- Valores anteriores
  new_values JSONB,   -- Valores novos
  changed_by VARCHAR, -- Quem alterou
  client_id UUID,
  created_at TIMESTAMP
);
```

---

## 📈 Próximas Melhorias Sugeridas

### Fase 3 - Automações Avançadas

1. **Notificações por Email** 
   - Enviar alertas 5 dias antes de vencer
   - Confirmação de pagamento recebido

2. **Integração com Calendário**
   - Sincronizar vencimentos com agenda do responsável
   - Lembretes automáticos

3. **Pagamento Automático**
   - Boleto integrado
   - PIX/Transferência

4. **Análises Preditivas**
   - Previsão de fluxo (próximos 30 dias)
   - Taxa de inadimplência por cliente

5. **Integração Contábil**
   - Exportar para sistema ERP
   - Saldos contábeis em tempo real

---

## 🚀 Como Testar

### 1. Criar um Contrato de Teste

```
1. Vá para um Cliente
2. Aba Contratos → [+ Novo Contrato]
3. Título: "Contrato Teste"
4. Valor Total: R$ 1.000
5. Parcelas: 5
6. Criar ✅
```

### 2. Marcar Primeira Parcela como Paga

```
1. Aba Financeiro
2. Tabela Parcelas
3. Parcela #1 → [Marcar como Paga]
4. ✅ Status muda para PAGO
5. 📊 Gráfico atualiza
6. 📝 Histórico registra
```

### 3. Aplicar Juros em Parcela Atrasada

```
1. Aba Financeiro
2. "Juros e Multa por Atraso"
3. Configure: 1% juros, 2% multa
4. Parcela atrasada aparece com cálculos
5. [Aplicar] na parcela
6. ✅ Valores são registrados
```

### 4. Exportar Relatório

```
1. Aba Financeiro
2. Botões de exportação no topo
3. Clique em [CSV], [HTML] ou [JSON]
4. ✅ Arquivo baixado
5. 📄 Abra no Excel ou navegador
```

---

## ⚙️ Configuração de Taxas (Customizável)

As taxas de juros e multa são configuráveis por vez que você acessa o componente:

```javascript
// Padrão
Taxa de Juros: 1% ao mês
Multa: 2% por atraso

// Você pode alterar para:
Taxa de Juros: 0.5% ao mês (para clientes bons)
Multa: 5% (para cobranças mais severas)
```

---

## 📞 Suporte e Documentação

- Cada componente tem JSDoc comentários
- Funções foram testadas e compilam sem erros
- Build status: ✅ **SUCESSO**

---

## 🎓 Resumo Técnico

| Feature | Status | Localização |
|---------|--------|------------|
| Marcar Parcelas Pagas | ✅ Ativa | ClientFinancialTab |
| Gráfico de Fluxo | ✅ Ativa | CashFlowChart |
| Notificações de Vencimento | ✅ Ativa | OverdueNotification |
| Juros e Multa | ✅ Ativa | InterestAndFineCalculator |
| Histórico de Mudanças | ✅ Ativa | InstallmentAuditLog |
| Exportar Relatórios | ✅ Ativa | ExportFinancialReport |
| Dashboard Global | ✅ Ativa | GlobalCashDashboard |

---

**Build Status:** ✅ **COMPILANDO SEM ERROS**  
**Servidor Dev:** 🟢 **RODANDO**  
**Data:** 2026-06-24

