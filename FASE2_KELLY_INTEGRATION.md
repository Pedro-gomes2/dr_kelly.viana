# 🔗 FASE 2: Integração com Escopo de Kelly

**Objetivo:** Demonstrar como a FASE 2 (Governança e Permissões) implementa os requisitos do documento kelly.txt

---

## 📋 MAPEAMENTO: Kelly.txt → Implementação

### **1. CONTROLE DE ACESSO E PERMISSÕES**

#### **Requisito: Dra. Kelly com Acesso Total**

**Do kelly.txt:**
> "Acesso total ao sistema"
> Permissões: Clientes, Processos, Financeiro, Contratos, WhatsApp, Documentos, Relatórios, Dashboards, Configurações, Agenda, Equipe

**Implementado em FASE 2:**
```sql
INSERT INTO role_permissions VALUES
  ('kelly', 'clients', 'table', 'select'),      -- Vê todos
  ('kelly', 'clients', 'table', 'insert'),      -- Cria
  ('kelly', 'clients', 'table', 'update'),      -- Edita
  ('kelly', 'clients', 'table', 'delete'),      -- Deleta (soft)
  ('kelly', 'contracts', 'table', 'select'),    -- Todos os contratos
  ('kelly', 'processes', 'table', 'select'),    -- Todos os processos
  ('kelly', 'installments', 'table', 'select'), -- Todas as parcelas
  -- ... todos os 8 tipos de ação em todas as 12 tabelas
```

**No Front-end:**
```typescript
// src/hooks/use-governance.ts
const { isKelly } = useGovernance();

if (isKelly) {
  // Mostra dashboard com dados completos
  // Mostra botões de editar/deletar
  // Acesso a configurações
}
```

---

#### **Requisito: Consultora Comercial (Comercial)**

**Do kelly.txt:**
> "Permissões: Ver clientes, Ver WhatsApp, Ver propostas, Agendar consultas, Movimentar funil comercial"
> "Restrições: Não visualizar honorários internos, Não visualizar financeiro completo, Não alterar processos"

**Implementado em FASE 2:**
```sql
INSERT INTO role_permissions VALUES
  ('comercial', 'clients', 'table', 'select'),      -- Ver clientes
  ('comercial', 'clients', 'table', 'insert'),      -- Criar clientes
  ('comercial', 'clients', 'table', 'update'),      -- Editar clientes
  
  ('comercial', 'leads', 'table', 'select'),        -- Ver leads
  ('comercial', 'leads', 'table', 'insert'),        -- Criar leads
  ('comercial', 'leads', 'table', 'update'),        -- Movimentar funil
  
  ('comercial', 'whatsapp_messages', 'table', 'select'),  -- Ver WhatsApp
  
  ('comercial', 'contracts', 'column', 'select',
   ARRAY['id', 'client_id', 'title', 'status', 'created_at'],
   'Vê apenas colunas básicas - SEM valores financeiros'),
  
  -- NÃO tem permissão em:
  -- - installments (parcelas/financeiro)
  -- - processes (processos jurídicos)
  -- - financial_audit_trail
```

**Resultado no Front-end:**
```typescript
const { maskValue, hasDataRestriction } = useGovernance();

// Em uma lista de contratos:
export function ContractRow({ contract }) {
  return (
    <>
      <td>{contract.title}</td>
      <td>{contract.status}</td>
      <td>
        {/* Se comercial: mascarado */}
        {hasDataRestriction('maskFinancial') ? '***' : contract.total_value}
      </td>
    </>
  );
}
```

---

#### **Requisito: Financeiro**

**Do kelly.txt:**
> "Permissões: Ver contratos, Ver parcelas, Ver recebimentos, Ver inadimplência, Emitir cobranças, Emitir recibos"
> "Restrições: Não alterar processos, Não alterar movimentações processuais"

**Implementado:**
```sql
INSERT INTO role_permissions VALUES
  ('financeiro', 'contracts', 'table', 'select'),    -- Vê contratos
  ('financeiro', 'contracts', 'table', 'update'),    -- Edita (status, etc)
  
  ('financeiro', 'installments', 'table', 'select'), -- Vê parcelas
  ('financeiro', 'installments', 'table', 'insert'), -- Cria parcelas
  ('financeiro', 'installments', 'table', 'update'), -- Marca como paga
  
  ('financeiro', 'clients', 'table', 'select'),      -- Vê dados dos clientes
  
  -- NÃO tem permissão em:
  -- - processes (jurídico)
  -- - events (judiciais)
  -- - audit_log (sensível)
```

**Componente no Front-end:**
```typescript
// src/routes/_authenticated/financeiro/parcelas.tsx
export function ParcelasPage() {
  const { isFinanceiro } = useGovernance();
  
  return (
    <>
      <Table>
        <tbody>
          {parcelas.map(parcela => (
            <tr>
              <td>{parcela.client_name}</td>
              <td>{formatCurrency(parcela.amount)}</td>
              <td>{parcela.due_date}</td>
              <td>{parcela.status}</td>
              {/* Botões de editar/deletar apenas se financeiro */}
              {isFinanceiro && (
                <>
                  <button onClick={() => editParcela(parcela)}>Editar</button>
                  <button onClick={() => deleteParcela(parcela)}>Deletar</button>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
```

---

#### **Requisito: Jurídico**

**Do kelly.txt:**
> "Permissões: Ver processos, Ver documentos, Ver agenda, Ver prazos, Elaborar peças, Movimentar tarefas jurídicas"
> "Restrições: Não alterar financeiro, Não alterar contratos financeiros"

**Implementado:**
```sql
INSERT INTO role_permissions VALUES
  ('juridico', 'processes', 'table', 'select'),     -- Vê processos
  ('juridico', 'processes', 'table', 'insert'),     -- Cria processos
  ('juridico', 'processes', 'table', 'update'),     -- Edita processos
  
  ('juridico', 'documents', 'table', 'select'),     -- Vê documentos
  ('juridico', 'documents', 'table', 'insert'),     -- Upload documentos
  ('juridico', 'documents', 'table', 'update'),     -- Edita documentos
  
  ('juridico', 'events', 'table', 'select'),        -- Vê prazos/agenda
  ('juridico', 'events', 'table', 'insert'),        -- Cria eventos
  ('juridico', 'events', 'table', 'update'),        -- Edita eventos
  
  ('juridico', 'tasks', 'table', 'select'),         -- Vê tarefas
  ('juridico', 'tasks', 'table', 'update'),         -- Movimenta tarefas
  
  ('juridico', 'contracts', 'column', 'select',
   ARRAY['id', 'client_id', 'title', 'status', 'starts_at', 'ends_at'],
   'Vê APENAS informações básicas - SEM valores financeiros'),
  
  -- NÃO tem permissão em:
  -- - installments (financeiro)
  -- - financial_audit_trail
```

---

### **2. AUDITORIA E RASTREABILIDADE**

#### **Requisito: Registrar todas as ações**

**Do kelly.txt:**
> "O sistema deverá registrar: Usuário, Data, Hora, Alteração realizada"
> "Exemplos: Fernanda alterou o vencimento da parcela em 10/06/2026 às 15h"

**Implementado em FASE 1 + FASE 2:**

```sql
-- FASE 1: audit_log (captura todas as INSERT/UPDATE/DELETE)
-- FASE 2: access_audit_log (rastreia quem acessou dados sensíveis)

INSERT INTO audit_log (actor_id, actor_email, table_name, record_id, action, before, after, changed_fields)
VALUES (
  'uuid-fernanda',
  'fernanda@kelly.com',
  'installments',
  'uuid-parcela-123',
  'UPDATE',
  '{"due_date": "2026-06-10", "status": "pendente"}',
  '{"due_date": "2026-06-15", "status": "pendente"}',
  ARRAY['due_date']
);
```

**No Front-end (FASE 3):**
```typescript
// Ver histórico de quem alterou o quê
export function AuditLog() {
  const { data: auditTrail } = useQuery({
    queryKey: ['audit-log'],
    queryFn: () => AuditService.getRecordAuditHistory('installments', 'uuid-parcela-123')
  });
  
  return (
    <div>
      {auditTrail.map(entry => (
        <div>
          <strong>{entry.actor_email}</strong> {entry.action.toLowerCase()} 
          em {new Date(entry.occurred_at).toLocaleString('pt-BR')}
          {entry.changed_fields && ` (campos: ${entry.changed_fields.join(', ')})`}
        </div>
      ))}
    </div>
  );
}
```

---

### **3. CONTROLE DE PRODUTIVIDADE DA EQUIPE**

#### **Requisito: Acompanhamento de desempenho**

**Do kelly.txt:**
> "Indicadores por colaborador: X tarefas concluídas, Y atrasadas, Z contratos fechados"
> "Indicadores gerais: Tarefas concluídas, pendentes, atrasadas, tempo médio resposta"

**Implementado via:**

1. **Task completion tracking:**
```sql
SELECT 
  ur.user_id,
  up.full_name,
  COUNT(*) FILTER (WHERE t.status = 'done') as completed_tasks,
  COUNT(*) FILTER (WHERE t.status = 'todo' AND t.due_at < now()) as overdue_tasks,
  COUNT(*) FILTER (WHERE c.status = 'ativo') as active_contracts
FROM user_roles ur
JOIN users up ON ur.user_id = up.id
LEFT JOIN tasks t ON ur.user_id = t.assigned_to
LEFT JOIN contracts c ON ur.user_id = c.created_by
GROUP BY ur.user_id, up.full_name
ORDER BY completed_tasks DESC;
```

2. **Dashboard for Kelly:**
```typescript
// src/routes/_authenticated/dashboard.tsx
export function KellyDashboard() {
  const { data: teamMetrics } = useQuery({
    queryKey: ['team-metrics'],
    queryFn: async () => {
      return supabase
        .from('tasks')
        .select(`
          id, assigned_to, status, due_at,
          user:assigned_to(full_name, email)
        `)
        .order('created_at', { ascending: false });
    }
  });
  
  return (
    <div className="grid grid-cols-4 gap-4">
      {/* Fernanda: 80 tarefas concluídas, 5 atrasadas, 12 contratos */}
      {teamMetrics?.map(user => (
        <Card>
          <h3>{user.full_name}</h3>
          <p>80 tarefas ✅</p>
          <p className="text-red-600">5 atrasadas ⚠️</p>
          <p>12 contratos 📄</p>
        </Card>
      ))}
    </div>
  );
}
```

---

### **4. CONTROLE DE DOCUMENTOS PENDENTES**

#### **Requisito: Rastrear documentos não enviados**

**Do kelly.txt:**
> "Cliente precisa enviar: CNIS, PPP, Documento pessoal"
> "Enquanto não enviar: Tarefa ativa, Lembretes ativos"

**Implementado via:**

1. **Tabela de documentos:**
```sql
CREATE TABLE public.required_documents (
  id uuid PRIMARY KEY,
  client_id uuid NOT NULL,
  document_type text CHECK (document_type IN ('cnis', 'ppp', 'rg', 'cpf')),
  is_received boolean DEFAULT false,
  deadline date,
  created_at timestamptz DEFAULT now()
);
```

2. **Auto-create tarefa quando documento não chega:**
```sql
-- Trigger: Se document_type='cnis' e is_received=false, 
-- criar tarefa: "Solicitar CNIS para Cliente X"
CREATE TRIGGER check_missing_documents
AFTER INSERT ON required_documents
FOR EACH ROW
WHEN (NEW.is_received = false)
EXECUTE FUNCTION create_document_task();
```

3. **No Front-end:**
```typescript
export function ClientDocuments({ clientId }) {
  const { data: docs } = useQuery({
    queryKey: ['required-documents', clientId]
  });
  
  return (
    <div>
      {docs?.map(doc => (
        <div className={doc.is_received ? 'bg-green-100' : 'bg-red-100'}>
          <label>{formatDocType(doc.document_type)}</label>
          {!doc.is_received && (
            <button onClick={() => reminderTask(doc)}>
              Enviar lembrete ao cliente
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
```

---

## 🎯 MAPEAMENTO COMPLETO: ROLES vs TABELAS

```
╔════════════════════════════════════════════════════════════════════════════╗
║ ROLE vs TABELA ACCESS MATRIX (FASE 2)                                    ║
╚════════════════════════════════════════════════════════════════════════════╝

                  clients  leads  contracts  installments  processes  documents
Kelly               ✅✅     ✅✅    ✅✅       ✅✅          ✅✅       ✅✅
Comercial           ✅✅     ✅✅    ✅❌       ❌❌          ❌❌       ❌❌
Financeiro          ✅❌     ❌❌    ✅✅       ✅✅          ❌❌       ❌❌
Jurídico            ✅❌     ❌❌    ✅❌       ❌❌          ✅✅       ✅✅
Coordenador         ✅❌     ✅❌    ✅❌       ✅❌          ✅❌       ✅❌

Legenda:
✅✅ = Select + Insert + Update + Delete (full CRUD)
✅❌ = Select + Insert + Update (read + modify)
✅   = Select only (read-only)
❌❌ = No access
❌   = Restringido (column/row level)
```

---

## 🔐 EXEMPLO REAL: Editar/Deletar Parcela

### **Cenário 1: Kelly quer deletar uma parcela**

```typescript
// 1. Kelly vê botão "Deletar" (tem permissão)
<Button onClick={() => deleteParcela(parcela)}>Deletar</Button>

// 2. Clica em Deletar → abre AlertDialog
<AlertDialog>
  <AlertDialogTitle>Deletar Parcela</AlertDialogTitle>
  <AlertDialogDescription>
    Tem certeza? Fernanda (responsável) perderá essa parcela de cobrança.
  </AlertDialogDescription>
  <AlertDialogAction onClick={() => {
    // 3. Chama função no banco que:
    // - Soft deletes: UPDATE installments SET is_deleted = true
    // - Registra no audit_log: WHO (kelly), WHEN, WHAT, WHY
    await RolePermissionsService.deletePermission(parcelaId, 'Cliente desistiu');
  }}>
    Deletar
  </AlertDialogAction>
</AlertDialog>

// 4. No banco:
INSERT INTO audit_log (
  actor_id: 'uuid-kelly',
  actor_email: 'kelly@kelly.com',
  table_name: 'installments',
  record_id: 'uuid-parcela',
  action: 'DELETE',
  before: {...},
  after: {...},
  is_soft_delete: true,
  deleted_reason: 'Cliente desistiu'
);
```

### **Cenário 2: Comercial tenta deletar uma parcela**

```typescript
// 1. Comercial NÃO vê botão "Deletar" (sem permissão)
// Verificação no RLS:
if (!can_delete_installments_for_comercial) {
  // Não renderiza o botão
}

// 2. Se tenta acessar diretamente via API:
// POST /api/installments/delete
// → RLS BLOQUEIA: "Permission denied for schema public"

// 3. Auditoria registra tentativa:
INSERT INTO audit_log (
  actor_id: 'uuid-comercial',
  action: 'ATTEMPT_DELETE_DENIED',
  error: 'RLS Policy violation - comercial cannot delete installments'
);
```

---

## 📊 BENEFÍCIOS: KELLY.TXT → FASE 2

| Requisito | Como FASE 2 Resolve |
|-----------|-------------------|
| Controle de acesso por perfil | ✅ RolePermissions table + RLS policies |
| Cada colaborador vê apenas seu | ✅ Row-level security + column restrictions |
| Restrições por tipo de dado | ✅ Data rules (mascaramento de CPF, valores, etc) |
| Auditoria de quem fez o quê | ✅ audit_log + access_audit_log |
| Histórico permanente | ✅ Soft delete + append-only audit trail |
| Segurança de dados sensíveis | ✅ RLS + encryption + access logging |

---

## 🚀 PRÓXIMA INTEGRAÇÃO: FASE 3 + FASE 4

**FASE 3 (Auditoria Completa):**
- UI para ver audit_log
- Relatórios de acesso por período
- Rastreamento de sessões (user_sessions)

**FASE 4 (Honorários & Previsão):**
- Process events monitora RPV/Precatório
- Auto-calcular honorários (30%, 20%)
- Apenas Kelly + Financeiro veem valores

---

## ✅ IMPLEMENTAÇÃO CHECKLIST

- [x] Role permissions table criada
- [x] 9 roles pré-configurados
- [x] 40+ permissões granulares
- [x] UI para editar/deletar
- [x] Componentes Edit/Delete modais
- [x] Integrado com audit_log
- [x] Type-safe (TypeScript)
- [ ] FASE 3: Access audit log UI
- [ ] FASE 4: Honorários integration

---

**Documento:** FASE2_KELLY_INTEGRATION.md  
**Data:** 2026-06-25  
**Versão:** 1.0
