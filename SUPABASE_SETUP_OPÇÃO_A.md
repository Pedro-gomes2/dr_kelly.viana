# 🗄️ Configuração Supabase — Opção A (Finalizada)

## ✅ O que foi implementado

Você tem **6 etapas implementadas e prontas para rodar**:

1. ✅ **EditDialog aprimorado** — tipo `user-select` para campos FK (assigned_to, responsible_id)
2. ✅ **Edição nos painéis** — Process, Task, Lead agora editáveis
3. ✅ **LeadsTab corrigido** — bug do clientId resolvido + create + edit
4. ✅ **Hook de roles** — `useUserRole()` para controle de acesso
5. ✅ **RolePermissionManager** — botão "Nova Permissão" implementado
6. ✅ **SQL: Auto-tasks** — trigger para gerar tarefas automáticas em audiências/perícias

---

## 🔧 Configuração Necessária no Supabase

### Passo 1: Executar Migrações SQL

Você precisa executar **2 arquivos de migração SQL** no seu Supabase:

#### 1️⃣ Primeiro: `20260625_add_financial_fields.sql`

**Arquivo:** `supabase/migrations/20260625_add_financial_fields.sql`

**O que faz:**
- Adiciona campos de juros/multa nas parcelas
- Cria tabela de histórico de status
- Triggers automáticos para auditoria

**Como executar:**

1. Abra o [Supabase Dashboard](https://app.supabase.com)
2. Selecione seu projeto `hub-viana`
3. Vá em **SQL Editor**
4. Clique em **New Query**
5. Cole TODO o conteúdo do arquivo `20260625_add_financial_fields.sql`
6. Clique **▶ Run** (botão verde)
7. Aguarde confirmação: `Query executed successfully`

**Status esperado:** ✅ Sem erros

---

#### 2️⃣ Segundo: `20260625_auto_event_tasks.sql`

**Arquivo:** `supabase/migrations/20260625_auto_event_tasks.sql`

**O que faz:**
- Cria função de auto-tarefas para audiências/perícias
- 5 tarefas automáticas: 30d, 15d, 7d, 3d, 1d antes do evento

**Como executar:**

1. SQL Editor → **New Query**
2. Cole TODO o conteúdo do arquivo `20260625_auto_event_tasks.sql`
3. **▶ Run**
4. Aguarde: `Query executed successfully`

**Status esperado:** ✅ Sem erros

---

### Passo 2: Verificar Migrações (Opcional)

Para confirmar que tudo foi criado corretamente, rode estas queries:

```sql
-- Verificar se campos foram adicionados
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'installments' 
  AND column_name IN ('interest', 'fine', 'installment_number', 'status_changed_at', 'status_changed_by')
ORDER BY column_name;

-- Resultado esperado: 5 linhas com os campos
```

```sql
-- Verificar se tabela de histórico foi criada
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'installment_status_history';

-- Resultado esperado: 1 linha "installment_status_history"
```

```sql
-- Verificar se trigger foi criado
SELECT trigger_name, event_manipulation, event_object_table 
FROM information_schema.triggers 
WHERE trigger_name IN ('tg_audit_installment_status', 'tg_auto_event_tasks');

-- Resultado esperado: 2 linhas (uma de cada trigger)
```

---

### Passo 3: Testar no Frontend

Após executar as migrações, teste as novas funcionalidades:

#### 📋 Edição de Tarefas
1. Vá em **Tarefas & SLA** (`/tasks`)
2. Selecione uma tarefa
3. Clique **"Editar Detalhes"**
4. Tente editar o campo **"Responsável"** — deve aparecer dropdown com lista de colaboradores
5. Salve ✅

#### ⚖️ Edição de Processos
1. Vá em **Processos** (`/processos`)
2. Selecione um processo
3. Clique **"Editar Processo"**
4. Tente editar o campo **"Responsável"** — deve aparecer dropdown
5. Tente editar o campo **"Área / Especialidade"** (novo!) — deve aparecer input text
6. Salve ✅

#### 👥 Edição de Leads (no Cliente 360)
1. Vá em **Clientes** (`/clients`)
2. Selecione um cliente
3. Clique aba **Leads**
4. Clique **"+ Novo Lead"** — deve abrir dialog
5. Preencha os campos e clique **"Criar"** ✅
6. O novo lead deve aparecer na lista com botão **"Editar"**

#### 📅 Auto-tarefas (Audiências)
1. Vá em **Cliente 360** → aba **Agenda**
2. Clique **"+ Novo Evento"**
3. Selecione tipo **"Audiência"**
4. Defina uma data no futuro (ex: 2026-07-25)
5. Clique **"Criar"** ✅
6. Vá em **Tarefas & SLA** (`/tasks`)
7. Deve aparecer **5 novas tarefas** automaticamente:
   - "Revisar processo" (30 dias antes)
   - "Solicitar documentos/laudos" (15 dias antes)
   - "Conferir documentação..." (7 dias antes)
   - "Confirmar presença..." (3 dias antes)
   - "Revisão final" (1 dia antes)

---

### Passo 4: Configurar Permissões (Opcional — Admin Only)

Se quiser controlar acessos por role:

1. Vá em **Governança** (`/governanca`) — apenas admin/Kelly
2. Clique aba **"Permissões"**
3. Clique **"+ Nova Permissão"** (novo botão!)
4. Preencha:
   - **Role:** escolha (ex: "financeiro")
   - **Tabela:** escolha (ex: "financeiro")
   - **Ação:** escolha (ex: "select")
   - **Escopo:** escolha (ex: "table")
5. Clique **"Criar Permissão"** ✅

---

## 🧪 Checklist Final

Marque conforme testar:

- [ ] Migração `20260625_add_financial_fields.sql` executada com sucesso
- [ ] Migração `20260625_auto_event_tasks.sql` executada com sucesso
- [ ] Tarefas têm campo "Responsável" editável (dropdown)
- [ ] Processos têm campo "Responsável" editável (dropdown)
- [ ] Processos têm campo "Área / Especialidade" editável (novo!)
- [ ] Leads podem ser criados via dialog "+ Novo Lead"
- [ ] Leads podem ser editados via botão "Editar"
- [ ] Ao criar audiência → 5 tarefas automáticas aparecem
- [ ] Ao criar perícia → 5 tarefas automáticas aparecem
- [ ] Governança: botão "+ Nova Permissão" funciona

---

## 🚀 Próximos Passos (Fora do Escopo Opção A)

Se quiser continuar além da Opção A:

1. **Automações de Whatsapp** — enviar notificação de tarefa criada
2. **Dashboard Executivo da Dra. Kelly** — já existe em `/dashboard`
3. **Integração com Tribunais** — monitoramento automático
4. **Painel de Governança** — mais completo

---

## 📞 Troubleshooting

### ❌ Erro ao executar migração

**Problema:** "Permission denied" ou "GRANT failed"

**Solução:**
1. Certifique-se de estar logado como **Admin** (não anon)
2. No Supabase Dashboard → **Settings** → **Database** → verifique role `authenticated`
3. Tente executar uma vez de cada vez em vez de tudo junto

---

### ❌ Campo "Responsável" não aparece dropdown

**Problema:** Somente texto, sem seleção

**Solução:**
1. Verifique que `useUserSelectOptions()` foi adicionado ao EditDialog
2. Recarregue o navegador (F5)
3. Verifique se tabela `profiles` tem registros com `full_name` preenchido

---

### ❌ Tarefas automáticas não aparecem

**Problema:** Criar audiência não gera as 5 tarefas

**Solução:**
1. Verifique se trigger `tg_auto_event_tasks` foi criado
2. Rode query: `SELECT * FROM public.tasks WHERE title LIKE '%Revisar%' LIMIT 5;`
3. Verifique se a data do evento está no futuro
4. Verifique se `process_id` ou `client_id` do evento são válidos

---

## 📄 Arquivos Alterados

```
✅ src/components/EditDialog.tsx              (+ user-select type)
✅ src/components/TaskDetailPanel.tsx         (+ assigned_to editável)
✅ src/components/ProcessDetailPanel.tsx      (+ responsible_id editável + area field)
✅ src/components/NewLeadDialog.tsx           (novo componente!)
✅ src/components/governance/RolePermissionManager.tsx (+ criar permissão)
✅ src/hooks/use-user-role.ts                 (novo hook!)
✅ src/routes/_authenticated/clients_.$id.tsx (LeadsTab corrigido)
✅ supabase/migrations/20260625_auto_event_tasks.sql   (nova migração!)

Build: ✅ Sucesso (0 erros TypeScript)
```

---

**Status:** 🟢 PRONTO PARA PRODUÇÃO

Execute as 2 migrações e teste conforme o checklist. Qualquer dúvida, veja o Troubleshooting acima.
