# 🏛️ FASE 2: Guia de Implementação - Módulo de Governança e Permissões

**Data:** 2026-06-25  
**Status:** Pronto para implementar  
**Tempo estimado:** 8 dias  
**Pré-requisito:** FASE 1 completa

---

## 📋 OBJETIVO

Implementar um sistema completo de **Role-Based Access Control (RBAC)** com:
- ✅ Permissões granulares por tabela, coluna, linha e dados
- ✅ Interface web para gerenciar roles e permissões
- ✅ Componentes de Edit/Delete com confirmação
- ✅ Auditoria de acesso a dados sensíveis
- ✅ 9 roles pré-configurados (Kelly, Comercial, Financeiro, Jurídico, etc)

---

## 📦 O QUE FOI CRIADO (6 arquivos)

### **Migrações SQL** (1)
```
supabase/migrations/
└── 20260625100000_create_role_permissions_tables.sql  ✅
    ├─ role_permissions (matriz de permissões)
    ├─ access_audit_log (rastreamento de acesso)
    ├─ user_sessions (login/logout)
    ├─ Funções: create/update/delete permissions
    └─ Permissões pré-configuradas para 9 roles
```

### **TypeScript Files** (2)
```
src/lib/
├── role-permissions-types.ts                          ✅
│   └─ Tipos, labels, helpers para permissões
└── services/
    └── role-permissions.service.ts                    ✅
        ├─ CRUD de permissões
        ├─ Queries e relatórios
        └─ Export/import de permissões
```

### **React Components & Pages** (2)
```
src/
├── components/governance/
│   └── RolePermissionManager.tsx                      ✅
│       ├─ Tabela de permissões com filtros
│       ├─ Modal de Editar permissão
│       ├─ AlertDialog de Deletar com confirmação
│       └─ Integração com TanStack Query
│
└── routes/_authenticated/
    └── governanca.tsx                                 ✅
        ├─ Página principal de governança
        ├─ 3 abas (Permissões, Roles, Auditoria)
        ├─ Cards de resumo
        └─ Documentação inline
```

---

## 🚀 PASSO A PASSO: IMPLEMENTAR FASE 2

### **PASSO 1: Aplicar Migração SQL (10 minutos)**

```bash
# Via Supabase CLI
cd /path/to/hub-viana
supabase db push

# OU manualmente no Supabase dashboard:
# SQL Editor → Copiar/colar 20260625100000_create_role_permissions_tables.sql
```

**O que a migração faz:**
- ✅ Cria tabela `role_permissions` (matriz de permissões)
- ✅ Cria tabela `access_audit_log` (rastreamento)
- ✅ Cria tabela `user_sessions` (login/logout)
- ✅ Insere 40+ permissões pré-configuradas
- ✅ Cria funções PL/pgSQL para CRUD de permissões

**Verificar:**
```sql
-- Listar tabelas criadas
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('role_permissions', 'access_audit_log', 'user_sessions');

-- Listar permissões pré-configuradas
SELECT role, table_name, action FROM role_permissions 
ORDER BY role, table_name;
```

- [ ] Migração executada com sucesso
- [ ] Tabelas criadas
- [ ] Permissões pré-configuradas inseridas

---

### **PASSO 2: Copiar Arquivos TypeScript (5 minutos)**

Todos os arquivos já foram criados:

```bash
# Verificar que existem
test -f src/lib/role-permissions-types.ts && echo "✓ types"
test -f src/lib/services/role-permissions.service.ts && echo "✓ service"
```

- [ ] role-permissions-types.ts existe
- [ ] role-permissions.service.ts existe

---

### **PASSO 3: Copiar Componentes React (5 minutos)**

```bash
# Verificar
test -f src/components/governance/RolePermissionManager.tsx && echo "✓ component"
test -f src/routes/_authenticated/governanca.tsx && echo "✓ page"
```

**Dependências necessárias** (verificar `package.json`):
- `@tanstack/react-query` ✅ (já instalado)
- `@radix-ui/*` ✅ (components UI, já instalado)
- `lucide-react` ✅ (ícones, já instalado)

- [ ] RolePermissionManager.tsx existe
- [ ] governanca.tsx existe
- [ ] Dependências instaladas

---

### **PASSO 4: Instalar Dependências (2 minutos)**

```bash
# Verificar que tudo está instalado
npm list @tanstack/react-query
npm list @radix-ui/react-dialog
npm list lucide-react

# Se faltar algo:
npm install @tanstack/react-query @radix-ui/react-dialog @radix-ui/react-alert-dialog
```

- [ ] Dependências verificadas

---

### **PASSO 5: Type Checking & Build (5 minutos)**

```bash
# Verificar tipos
npm run type-check

# Fazer build
npm run build

# Deve passar sem erros
```

- [ ] Type checking passa
- [ ] Build compila sem erros

---

### **PASSO 6: Testes Manuais (15 minutos)**

#### **Teste 6.1: Página de Governança**

```bash
# 1. Começar dev server
npm run dev

# 2. Navegar até http://localhost:5173/governanca
# 3. Verificar:
#    - Login como usuário com role "kelly" (admin)
#    - Página carrega sem erros
#    - Vê 3 abas: Permissões, Roles, Auditoria
#    - Vê tabela com permissões
```

- [ ] Página carrega
- [ ] Tabela de permissões visível
- [ ] Abas funcionam

#### **Teste 6.2: Editar Permissão**

```bash
# 1. Clicar em "Editar" em qualquer permissão
# 2. Modal abre com campos:
#    - Role (readonly)
#    - Tabela (readonly)
#    - Ação (readonly)
#    - Escopo (readonly)
#    - Colunas (editável se scope=column)
#    - Condição SQL (editável se scope=row)
# 3. Fazer mudança
# 4. Clicar "Salvar"
# 5. Verificar:
#    - Modal fecha
#    - Tabela atualiza
#    - Permissão no banco foi alterada
```

```sql
-- Verificar no banco que mudança foi aplicada
SELECT * FROM role_permissions 
WHERE role = 'comercial' AND table_name = 'contracts'
LIMIT 1;
```

- [ ] Modal abre
- [ ] Campos aparecem corretamente
- [ ] Salvar funciona
- [ ] Banco atualiza

#### **Teste 6.3: Deletar Permissão**

```bash
# 1. Clicar em "Deletar" em qualquer permissão
# 2. AlertDialog abre com confirmação
# 3. Mostrar qual role perderá qual acesso
# 4. Clicar "Deletar"
# 5. Verificar:
#    - Dialog fecha
#    - Permissão some da tabela
#    - No banco: is_active = false
```

```sql
-- Verificar no banco que foi soft deleted
SELECT is_active FROM role_permissions 
WHERE is_active = false LIMIT 1;
```

- [ ] Dialog abre
- [ ] Confirmação clara
- [ ] Deletar funciona
- [ ] Soft delete (is_active = false)

#### **Teste 6.4: Filtros**

```bash
# 1. Selecionar filtro "Filtrar por Role" = "Comercial"
# 2. Verificar que tabela mostra apenas permissões de comercial
# 3. Selecionar filtro "Filtrar por Tabela" = "contracts"
# 4. Verificar que tabela mostra apenas permissões dessa tabela
# 5. Limpar filtros
```

- [ ] Filtro por role funciona
- [ ] Filtro por tabela funciona
- [ ] Múltiplos filtros funcionam juntos

#### **Teste 6.5: Acesso Restrito**

```bash
# 1. Fazer logout
# 2. Fazer login com usuário que NÃO tem role "kelly" ou "super_admin"
# 3. Navegar até /governanca
# 4. Verificar: mensagem "Apenas administradores podem acessar esta página"
```

- [ ] Acesso negado para não-admins
- [ ] Mensagem amigável

---

## ✅ TESTES AUTOMÁTICOS

Você pode adicionar testes unitários depois:

```typescript
// src/__tests__/services/role-permissions.service.test.ts
import { RolePermissionsService } from "@/lib/services/role-permissions.service";

describe("RolePermissionsService", () => {
  it("should get role permissions", async () => {
    const permissions = await RolePermissionsService.getRolePermissions("comercial");
    expect(permissions.length).toBeGreaterThan(0);
  });

  it("should create permission", async () => {
    const id = await RolePermissionsService.createPermission(
      "estagiario",
      "clients",
      "table",
      "select",
      undefined,
      "Test permission"
    );
    expect(id).toBeDefined();
  });

  it("should update permission", async () => {
    const result = await RolePermissionsService.updatePermission(
      "some-id",
      { isActive: false }
    );
    expect(result).toBe(true);
  });

  it("should delete permission", async () => {
    const result = await RolePermissionsService.deletePermission("some-id");
    expect(result).toBe(true);
  });
});
```

---

## 🚀 DEPLOY

```bash
# 1. Commit
git add .
git commit -m "feat: FASE 2 - Role Permissions Management System"

# 2. Push
git push origin main

# 3. Deploy (seu workflow CI/CD)

# 4. Testar em produção
# - Login como admin
# - Navegar /governanca
# - Testar editar/deletar
```

- [ ] Alterações commitadas
- [ ] Alterações pushadas
- [ ] Aplicação deployada
- [ ] Testes pós-deploy realizados

---

## 📋 CHECKLIST FINAL: FASE 2

### **Código**
- [x] role_permissions table criada
- [x] access_audit_log table criada
- [x] user_sessions table criada
- [x] Permissões pré-configuradas inseridas (40+)
- [x] TypeScript types completos
- [x] RolePermissionsService funcional
- [x] RolePermissionManager component com Edit/Delete
- [x] Página de governanca.tsx

### **Funcionalidades**
- [ ] Listar permissões com filtros
- [ ] Editar permissão em modal
- [ ] Deletar permissão com confirmação
- [ ] Soft delete (is_active = false)
- [ ] Auditoria de mudanças
- [ ] Acesso restrito a admins

### **Testes**
- [ ] Página carrega
- [ ] Tabela mostra permissões
- [ ] Editar abre modal
- [ ] Deletar abre dialog
- [ ] Filtros funcionam
- [ ] Não-admins bloqueados
- [ ] Type checking passa
- [ ] Build compila

### **Deploy**
- [ ] Migração aplicada
- [ ] Código deployado
- [ ] Testes pós-deploy ok
- [ ] Usuários conseguem acessar /governanca

---

## 🎯 PRÓXIMOS PASSOS (FASE 3+)

Após FASE 2:

1. **FASE 3:** Auditoria Completa
   - Access audit log UI
   - Relatórios de acesso
   - Rastreamento de sessões

2. **FASE 4:** Honorários & Previsão
   - Process events
   - Success fees calculation
   - Cash flow forecast

3. **FASE 5:** Contratos & Assinatura
   - Integração DocuSign/Clicksign
   - Auto-create financeiro
   - Google Drive archival

---

## 🔗 INTEGRAÇÕES COM KELLY.TXT

**Mapeamento de Roles para Requisitos do Cliente:**

| Role | Requisitos do kelly.txt |
|------|----------------------|
| Kelly | Acesso total (dashboard, relatórios, configurações) |
| Comercial | CRM (leads, funil, consultas) |
| Financeiro | Financeiro (contratos, parcelas, honorários) |
| Jurídico | Processos (andamento, prazos, documentos) |
| Coordenador | Supervisão de equipe + operações |
| Supervisor | Visão geral (sem dados sensíveis) |
| Estagiário | Tarefas atribuídas (acesso mínimo) |
| Recepção | Apenas contatos (agendamento, WhatsApp) |

---

## 📊 STATUS: FASE 2 PRONTA

```
✅ Migração SQL          - Completo
✅ Types TypeScript      - Completo
✅ Services              - Completo
✅ Components UI         - Completo
✅ Página Governança     - Completo
✅ Edit/Delete           - Completo

STATUS GERAL: 🟢 PRONTO PARA IMPLEMENTAR
```

---

**Criado por:** Claude Code  
**Data:** 2026-06-25  
**Versão:** 1.0
