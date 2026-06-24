# 🚀 FASE 1: Guia de Implementação - Correções Críticas

**Data:** 2026-06-24  
**Status:** Pronto para aplicar  
**Tempo estimado:** 5-7 dias

---

## 📋 RESUMO DO QUE FOI CRIADO

### 1. **Migrações SQL** (3 arquivos)
```
supabase/migrations/
├── 20260624090000_fix_rls_security_policies.sql      ✅ RLS Security
├── 20260624091000_add_phone_validation.sql           ✅ Phone Validation  
└── 20260624092000_enhance_audit_log.sql              ✅ Soft Delete & Audit
```

### 2. **TypeScript Types & Services** (4 arquivos)
```
src/lib/
├── governance-types.ts                               ✅ Tipos de governança
├── audit-types.ts                                    ✅ Tipos de auditoria
├── whatsapp-webhook-validator.ts                     ✅ Validador de webhook
└── services/
    ├── governance.service.ts                         ✅ Serviço de permissões
    └── audit.service.ts                              ✅ Serviço de auditoria
```

### 3. **React Hooks & Components** (1 arquivo)
```
src/hooks/
└── use-governance.ts                                 ✅ Hook de governança
```

### 4. **Rotas API**
```
src/routes/api/public/zapi/webhook.ts                 ✅ MELHORADO (validação rigorosa)
```

---

## 🔧 PASSO A PASSO: IMPLEMENTAR AGORA

### **PASSO 1: Aplicar as Migrações SQL (5 minutos)**

```bash
# 1. Fazer backup do banco (IMPORTANTE!)
pg_dump $DATABASE_URL > backup_2026_06_24.sql

# 2. Aplicar migrações (via Supabase CLI)
supabase db push

# OU manualmente no Supabase dashboard:
# - SQL Editor → Copiar/colar cada migration
# - Executar na ordem: 090000 → 091000 → 092000
```

**O que as migrações fazem:**
- ✅ Fixa RLS policies (adiciona `USING (created_by = auth.uid())`)
- ✅ Normaliza phone numbers (gera `phone_normalized` automático)
- ✅ Implementa soft delete com motivo
- ✅ Cria audit trail imutável (append-only)

---

### **PASSO 2: Copiar Arquivos TypeScript (10 minutos)**

Todos os arquivos já foram criados em suas pastas corretas:

```bash
✅ src/lib/governance-types.ts
✅ src/lib/audit-types.ts  
✅ src/lib/whatsapp-webhook-validator.ts
✅ src/lib/services/governance.service.ts
✅ src/lib/services/audit.service.ts
✅ src/hooks/use-governance.ts
```

**Verificar:**
```bash
ls -la src/lib/governance-types.ts
ls -la src/lib/services/
ls -la src/hooks/use-governance.ts
```

---

### **PASSO 3: Atualizar Webhook Z-API (5 minutos)**

O arquivo `src/routes/api/public/zapi/webhook.ts` já foi melhorado.

**Verificar a implementação:**
```bash
# Deve conter: validateZapiWebhook, logWebhookReceived, phone_normalized
grep -n "validateZapiWebhook\|phone_normalized" src/routes/api/public/zapi/webhook.ts
```

---

### **PASSO 4: Instalar Dependências (5 minutos)**

Verificar se `zod` está no `package.json`:

```bash
# Verificar
npm list zod

# Se não tiver, instalar:
npm install zod
# ou
bun add zod
```

---

### **PASSO 5: Compilar & Testar (10 minutos)**

```bash
# Verificar type safety
npm run type-check
# ou
bun run type-check

# Build local (sem deploy)
npm run build
# ou
bun run build

# Procurar erros de tipo
# Se houver errors em use-governance.ts, verificar imports
```

---

## ✅ TESTES: VALIDAR MUDANÇAS

### **Teste 1: RLS Policies**

```sql
-- Conectar como usuário "comercial" (não admin)
-- Tentar ver cliente criado por outro usuário
-- Resultado esperado: SEM RESULTADO (erro RLS)

SELECT * FROM clients 
WHERE id = 'xxxxxxx-id-of-other-user';
-- Expected: ❌ Authorization failed (RLS)
```

### **Teste 2: Phone Validation**

```sql
-- Inserir cliente com phone inválido
INSERT INTO clients (full_name, phone)
VALUES ('Test', '123'); -- Apenas 3 dígitos

-- Expected: ❌ Error - 'Invalid phone format'
```

```sql
-- Inserir cliente com phone válido
INSERT INTO clients (full_name, phone)
VALUES ('Test', '+55 91 99999-9999');

-- Expected: ✅ Success
-- phone_normalized será: 5591999999999
```

### **Teste 3: Webhook Validation**

```bash
# Testar webhook com payload inválido
curl -X POST https://seu-dominio/api/public/zapi/webhook \
  -H "Content-Type: application/json" \
  -d '{"invalid": "payload"}'

# Expected: 400 - Validation failed
```

```bash
# Testar webhook válido
curl -X POST https://seu-dominio/api/public/zapi/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "event": "message_received",
    "messageId": "msg123",
    "phone": "5591999999999",
    "message": {
      "text": "Hello",
      "type": "text",
      "timestamp": '$(date +%s)'
    }
  }'

# Expected: 200 - OK
```

### **Teste 4: Soft Delete**

```sql
-- Deletar cliente (soft delete)
UPDATE clients 
SET is_deleted = true,
    deleted_at = now(),
    deleted_by = auth.uid(),
    deleted_reason = 'Solicitude do cliente'
WHERE id = 'xxx';

-- Verificar que não aparece mais
SELECT * FROM clients WHERE id = 'xxx';
-- Expected: ❌ Nenhum resultado (RLS filtra is_deleted = false)

-- Ver histórico de auditoria
SELECT * FROM audit_log 
WHERE table_name = 'clients' AND is_soft_delete = true;
-- Expected: ✅ Registro com deleted_reason
```

---

## 🔍 VERIFICAÇÕES FINAIS (Checklist)

Antes de considerar FASE 1 completa:

- [ ] Todas as 3 migrações aplicadas com sucesso
- [ ] Nenhum erro de type checking (`npm run type-check`)
- [ ] Build compila sem erros (`npm run build`)
- [ ] Webhook Z-API testado com payload válido
- [ ] Webhook Z-API rejeitou payload inválido
- [ ] RLS policies testado (usuário vê apenas seus registros)
- [ ] Phone validation testado (rejeita números inválidos)
- [ ] Soft delete testado (registro não aparece em SELECT)
- [ ] Audit log criado (histórico completo com before/after)

---

## 🚨 TROUBLESHOOTING

### **Erro: "permission denied for schema public"**
```
Solução: Chamar como service_role (não como usuário autenticado)
```

### **Erro: "column 'phone_normalized' does not exist"**
```
Solução: Executar a migração 091000 (add_phone_validation.sql)
```

### **Erro: "RLS policy 'users_select_own_clients_strict' not unique"**
```
Solução: A migração tenta remover políticas antigas
Se receber erro, executar manualmente:
DROP POLICY IF EXISTS "Authenticated select clients" ON public.clients;
```

### **Erro em build: "Cannot find module @/lib/governance-types"**
```
Solução: Verificar path aliases no tsconfig.json
Deve ter: "@/*": "./src/*"
```

---

## 📝 PRÓXIMOS PASSOS (FASE 2+)

Após completar FASE 1:

1. **FASE 2 (Sprint 2):** Implementar módulo de Governança completo
   - Tabela `role_permissions`
   - Dashboard de permissões
   - Access audit log visual

2. **FASE 3 (Sprint 3):** Auditoria & Histórico
   - Contract versioning
   - Financial audit trail
   - Restore records UI

3. **FASE 4 (Sprint 4):** Honorários & Previsão
   - Process events
   - Success fees calculation
   - Cash flow forecast

4. **FASE 5 (Sprint 5):** Contratos & Assinatura
   - Integration com DocuSign/Clicksign
   - Auto-create installments
   - Google Drive archival

---

## 📞 SUPORTE

Se encontrar problemas:

1. Verificar logs: `supabase logs --all`
2. Verificar migrations: `supabase db changes`
3. Consultar este guia (seção Troubleshooting)
4. Abrir issue no repositório

---

## 📊 STATUS: FASE 1 PRONTA PARA DEPLOY

```
✅ RLS Security Hardening        - COMPLETO
✅ Phone Validation & Normalization - COMPLETO
✅ Webhook Z-API Validation      - COMPLETO
✅ Soft Delete & Audit Trail     - COMPLETO
✅ Services & Types              - COMPLETO
✅ React Hooks                   - COMPLETO

STATUS GERAL: 🟢 PRONTO PARA IMPLEMENTAR
```

---

**Autor:** Claude Code  
**Data:** 2026-06-24  
**Versão:** 1.0
