# 🗄️ Configuração de Banco de Dados

## ✅ O que você precisa fazer

Você **precisa executar 1 migração SQL** para ativar todos os recursos financeiros implementados.

---

## 📊 O que será adicionado ao banco

### Novos Campos na Tabela `installments`:
```sql
- interest (numeric)          -- Juros aplicados
- fine (numeric)              -- Multa por atraso
- installment_number (int)    -- Número da parcela
- status_changed_at (timestamp) -- Quando o status mudou
- status_changed_by (uuid)    -- Quem alterou o status
```

### Novas Tabelas:
```sql
- installment_status_history  -- Histórico de mudanças de status
```

### Novos Triggers:
```sql
- tg_audit_installment_status -- Rastreia mudanças de status automaticamente
```

### Novas Funções SQL:
```sql
- calculate_installment_fees() -- Calcula juros e multa
- apply_fees_to_installment() -- Aplica juros e multa
- get_installments_summary()   -- Resumo de parcelas
```

---

## 🚀 Como Executar a Migração

### Opção 1: Via Supabase Dashboard (Recomendado)

1. **Abra o Supabase**
   - Vá em: https://app.supabase.com
   - Faça login com sua conta

2. **Acesse seu Projeto**
   - Procure por "hub-viana" ou seu nome de projeto

3. **Vá para SQL Editor**
   - No menu lateral → "SQL Editor"
   - Clique em "New Query"

4. **Cole o Arquivo de Migração**
   - Abra: `/supabase/migrations/20260625_add_financial_fields.sql`
   - Copie TODO o conteúdo
   - Cole na SQL Editor do Supabase

5. **Execute a Query**
   - Clique no botão "▶ Run" (verde)
   - Aguarde a confirmação ✅

6. **Verificar Resultado**
   - Você deve ver: "Query executed successfully"
   - Se houver erro, veja a seção "Troubleshooting" abaixo

---

### Opção 2: Via Supabase CLI (Automático)

Se você usa Supabase CLI:

```bash
# 1. Certifique-se de estar no diretório do projeto
cd c:\Users\JP\Desktop\hub-viana

# 2. Execute as migrações pendentes
supabase db push

# 3. Confirme quando solicitado
```

---

### Opção 3: Executar Linha por Linha

Se alguma coisa falhar, execute cada seção separadamente:

**Passo 1: Adicionar Campos**
```sql
ALTER TABLE public.installments
ADD COLUMN IF NOT EXISTS interest numeric(14,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS fine numeric(14,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS installment_number integer,
ADD COLUMN IF NOT EXISTS status_changed_at timestamptz,
ADD COLUMN IF NOT EXISTS status_changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
```

**Passo 2: Atualizar Dados Existentes**
```sql
UPDATE public.installments
SET installment_number = number
WHERE installment_number IS NULL AND number IS NOT NULL;

UPDATE public.installments
SET status_changed_at = created_at
WHERE status_changed_at IS NULL;
```

**Passo 3: Executar o Resto da Migração**
- Copy/paste os índices, triggers e funções do arquivo original

---

## ✅ Como Verificar se Funcionou

### Via SQL Query:

```sql
-- Verificar se os campos foram adicionados
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'installments' 
ORDER BY column_name;

-- Você deve ver:
-- interest, fine, installment_number, status_changed_at, status_changed_by
```

```sql
-- Verificar se a tabela de histórico foi criada
SELECT * FROM information_schema.tables 
WHERE table_name = 'installment_status_history';

-- Deve retornar uma linha
```

```sql
-- Verificar se os triggers foram criados
SELECT * FROM information_schema.triggers 
WHERE trigger_name = 'tg_audit_installment_status';

-- Deve retornar uma linha
```

---

## 🐛 Troubleshooting

### ❌ Erro: "Column already exists"
**Solução:** Os campos já existem. Prossiga normalmente - o `IF NOT EXISTS` previne duplicatas.

### ❌ Erro: "Permission denied"
**Solução:** 
- Certifique-se de estar conectado com user `postgres` ou `service_role`
- No Supabase, vá em Database → Users e verifique permissões

### ❌ Erro: "Type already exists"
**Solução:** Normal - significa que os tipos já foram criados em migrações anteriores.

### ❌ Erro na Função
**Solução:**
1. Copie apenas a seção da função problemática
2. Adicione `DROP FUNCTION IF EXISTS` antes
3. Tente novamente

Exemplo:
```sql
DROP FUNCTION IF EXISTS public.calculate_installment_fees CASCADE;
-- Depois cole a função novamente
```

---

## 📋 Checklist Pós-Migração

- [ ] Executou a migração sem erros
- [ ] Verificou os campos com a query `SELECT column_name...`
- [ ] Testou criar uma nova parcela (deve ter campos vazios para interest/fine)
- [ ] Testou "Marcar como Paga" em uma parcela
- [ ] Viu o histórico de mudanças aparecer em `installment_status_history`
- [ ] Testou calcular juros em uma parcela atrasada
- [ ] Viu o valor de juros/multa aparecer na parcela

---

## 🎯 Próximos Passos

Após executar a migração:

1. **Recarregue a Aplicação**
   ```bash
   npm run dev
   ```
   ou F5 no navegador

2. **Teste as Funcionalidades**
   - Cliente → Financeiro → [Marcar como Paga]
   - Cliente → Financeiro → "Juros e Multa" → Configure e aplique
   - Cliente → Financeiro → "Histórico de Mudanças" → Deve aparecer as alterações

3. **Verifique o Histórico**
   - Cada ação é registrada em `installment_status_history`
   - Veja no SQL: `SELECT * FROM installment_status_history LIMIT 10;`

---

## 💾 Backup (Recomendado Antes)

Se quer fazer backup antes de executar:

```bash
# Via Supabase CLI
supabase db download

# Isso cria um arquivo .sql com o dump completo
# Salve em local seguro
```

Ou via Supabase Dashboard:
- Database → Backups → Create backup

---

## 📞 Precisa de Ajuda?

**Erro específico?**

1. Copie toda a mensagem de erro
2. Procure por ela em `DATABASE_SETUP.md` (este arquivo)
3. Se não encontrar, verifique que:
   - Você está no projeto correto
   - Está conectado como admin/service_role
   - Não há permissões restritivas

---

## 🔄 Reverte a Migração (se necessário)

Se por algum motivo precisar reverter:

```sql
-- ⚠️ CUIDADO: Isto é irreversível!

-- Remover triggers
DROP TRIGGER IF EXISTS tg_audit_installment_status ON public.installments;

-- Remover funções
DROP FUNCTION IF EXISTS public.tg_audit_installment_status_change CASCADE;
DROP FUNCTION IF EXISTS public.calculate_installment_fees CASCADE;
DROP FUNCTION IF EXISTS public.apply_fees_to_installment CASCADE;
DROP FUNCTION IF EXISTS public.get_installments_summary CASCADE;

-- Remover tabela de histórico
DROP TABLE IF EXISTS public.installment_status_history CASCADE;

-- Remover colunas (opcional - conserva espaço do disco)
ALTER TABLE public.installments
DROP COLUMN IF EXISTS interest,
DROP COLUMN IF EXISTS fine,
DROP COLUMN IF EXISTS installment_number,
DROP COLUMN IF EXISTS status_changed_at,
DROP COLUMN IF EXISTS status_changed_by;
```

---

## 📊 Estrutura Final (Após Migração)

```
installments
├── id (uuid, PK)
├── contract_id (uuid, FK)
├── client_id (uuid, FK)
├── number (int)
├── amount (numeric)
├── due_date (date)
├── paid_at (date)         ← Já existia
├── payment_method (text)
├── status (enum)
├── interest (numeric)     ← NOVO
├── fine (numeric)         ← NOVO
├── installment_number (int) ← NOVO
├── status_changed_at (timestamp) ← NOVO
├── status_changed_by (uuid) ← NOVO
├── notes (text)
├── created_at (timestamp)
└── updated_at (timestamp)

installment_status_history ← NOVA TABELA
├── id (bigserial, PK)
├── installment_id (uuid, FK)
├── old_status (enum)
├── new_status (enum)
├── changed_at (timestamp)
├── changed_by (uuid)
├── reason (text)
├── interest_applied (numeric)
└── fine_applied (numeric)
```

---

**Status:** ✅ Pronto para executar  
**Tempo estimado:** 2-5 minutos  
**Risco:** Baixo (apenas adiciona colunas e funções)

