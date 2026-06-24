# ✅ DEPLOYMENT CHECKLIST - FASE 1

**Data de Criação:** 2026-06-24  
**Status:** Ready for Deployment  
**Tempo de Deploy:** ~30 minutos  

---

## 📋 PRÉ-DEPLOYMENT

### Pré-Requisitos
- [ ] Acesso ao Supabase dashboard
- [ ] Acesso ao repositório git
- [ ] Node.js/Bun instalado localmente
- [ ] Backup do banco realizado

```bash
# Fazer backup AGORA!
pg_dump postgresql://user:pass@host/dbname > backup_2026_06_24.sql
```

---

## 🚀 DEPLOYMENT STEPS

### **Step 1: Apply Migrations (5 min)**

```bash
# Option A: Via Supabase CLI
cd /path/to/hub-viana
supabase db push

# Option B: Manual (Supabase Dashboard)
# 1. Go to SQL Editor
# 2. Copy & paste each migration file (in order):
#    - 20260624090000_fix_rls_security_policies.sql
#    - 20260624091000_add_phone_validation.sql
#    - 20260624092000_enhance_audit_log.sql
# 3. Execute each
```

**Expected Output:**
```
✓ 20260624090000_fix_rls_security_policies.sql
✓ 20260624091000_add_phone_validation.sql
✓ 20260624092000_enhance_audit_log.sql
```

- [ ] Migration 090000 executed
- [ ] Migration 091000 executed
- [ ] Migration 092000 executed
- [ ] No errors in logs

---

### **Step 2: Verify Migrations (3 min)**

```sql
-- Verificar que phone_normalized foi criado
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'clients' AND column_name = 'phone_normalized';
-- Expected: phone_normalized (1 row)

-- Verificar que RLS policies foram atualizadas
SELECT policyname FROM pg_policies 
WHERE tablename = 'clients' AND policyname LIKE 'users_%';
-- Expected: 4 policies (select, insert, update, delete)

-- Verificar soft delete columns
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'clients' AND column_name LIKE 'deleted_%';
-- Expected: deleted_at, deleted_by, deleted_reason (3 rows)
```

- [ ] phone_normalized column exists
- [ ] RLS policies updated
- [ ] Soft delete columns added

---

### **Step 3: Copy TypeScript Files (5 min)**

Todos os arquivos já estão criados. Verificar:

```bash
# Verificar que todos os arquivos existem
test -f src/lib/governance-types.ts && echo "✓ governance-types.ts"
test -f src/lib/audit-types.ts && echo "✓ audit-types.ts"
test -f src/lib/whatsapp-webhook-validator.ts && echo "✓ whatsapp-webhook-validator.ts"
test -f src/lib/services/governance.service.ts && echo "✓ governance.service.ts"
test -f src/lib/services/audit.service.ts && echo "✓ audit.service.ts"
test -f src/hooks/use-governance.ts && echo "✓ use-governance.ts"
```

- [ ] governance-types.ts exists
- [ ] audit-types.ts exists
- [ ] whatsapp-webhook-validator.ts exists
- [ ] governance.service.ts exists
- [ ] audit.service.ts exists
- [ ] use-governance.ts exists

---

### **Step 4: Verify Dependencies (2 min)**

```bash
# Verificar que zod está instalado
npm list zod
# ou
bun list zod

# Se não tiver, instalar:
npm install zod
# ou
bun add zod
```

- [ ] zod dependency installed

---

### **Step 5: Type Checking (3 min)**

```bash
# Fazer type checking
npm run type-check
# ou
bun run type-check

# Output esperado:
# ✓ 0 errors
```

- [ ] npm run type-check passes

---

### **Step 6: Build (5 min)**

```bash
# Build do projeto
npm run build
# ou
bun run build

# Output esperado:
# ✓ Build successful
# ✓ dist/ folder created
```

- [ ] npm run build passes
- [ ] No build errors

---

### **Step 7: Manual Testing (10 min)**

#### **Test 7.1: RLS Policies**

```bash
# Conectar ao banco como usuário "comercial"
# (criar user teste se necessário)

# Tentar ver cliente criado por outro usuário
SELECT * FROM clients WHERE created_by != current_user_id LIMIT 1;

# Expected: 0 rows (RLS rejeita)
```

- [ ] RLS policies working

#### **Test 7.2: Phone Validation**

```bash
# Tentar inserir phone inválido
INSERT INTO clients (full_name, phone) VALUES ('Test', '123');

# Expected: Error - Invalid phone format

# Inserir phone válido
INSERT INTO clients (full_name, phone) VALUES ('Test', '+55 91 99999999');

# Expected: Success
# phone_normalized será: 5591999999999
```

- [ ] Phone validation working
- [ ] Phone normalization working

#### **Test 7.3: Webhook Validation**

```bash
# Testar com payload inválido
curl -X POST https://seu-dominio/api/public/zapi/webhook \
  -H "Content-Type: application/json" \
  -d '{"invalid": "json"}'

# Expected: 400 Bad Request

# Testar com payload válido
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

# Expected: 200 OK
```

- [ ] Webhook validation working

#### **Test 7.4: Soft Delete**

```bash
-- Soft delete um cliente
UPDATE clients 
SET is_deleted = true,
    deleted_at = now(),
    deleted_reason = 'Test soft delete'
WHERE id = 'xxx';

-- Verificar que não aparece mais
SELECT * FROM clients WHERE is_deleted = false;

-- Expected: Cliente não aparece

-- Verificar audit log
SELECT * FROM audit_log 
WHERE is_soft_delete = true 
ORDER BY occurred_at DESC LIMIT 1;

-- Expected: Registro com deleted_reason
```

- [ ] Soft delete working
- [ ] Audit log recording deletes

---

### **Step 8: Production Deployment (5 min)**

```bash
# 1. Commit changes
git add .
git commit -m "feat: FASE 1 - RLS security, phone validation, webhook security"

# 2. Push to repository
git push origin main

# 3. Deploy (seu workflow)
# - GitHub Actions
# - Vercel
# - Manual deployment
# - etc

# 4. Monitor logs
tail -f supabase.logs
tail -f application.logs
```

- [ ] Changes committed
- [ ] Changes pushed
- [ ] Application deployed
- [ ] Logs monitored

---

### **Step 9: Post-Deployment Validation (5 min)**

```bash
# 1. Verificar que site está online
curl https://seu-dominio/health
# Expected: 200 OK

# 2. Testar webhook em production
curl -X POST https://seu-dominio/api/public/zapi/webhook ...

# 3. Verificar logs de erro
# No errors related to governance, audit, whatsapp

# 4. Validar RLS com user real
# Login com usuario "comercial"
# Verificar que vê apenas seus clientes
```

- [ ] Site is online
- [ ] Webhook working in production
- [ ] No error logs
- [ ] RLS working with real users

---

## 🔄 Rollback Plan (Emergency Only)

Se algo der errado:

```bash
# 1. Restore database backup
psql postgresql://user:pass@host/dbname < backup_2026_06_24.sql

# 2. Revert code changes
git revert HEAD

# 3. Redeploy
# (seu workflow)
```

---

## 📊 Post-Deployment Report

Após deployment bem-sucedido:

- [ ] All tests passing
- [ ] No breaking changes
- [ ] Performance stable
- [ ] Logs clean (no errors)
- [ ] Users report no issues
- [ ] Security improvements verified

---

## 📝 Sign-Off Checklist

| Item | Status | Notes |
|------|--------|-------|
| Migrations applied | ✓/✗ | |
| Type checking | ✓/✗ | |
| Build successful | ✓/✗ | |
| RLS tested | ✓/✗ | |
| Phone validation tested | ✓/✗ | |
| Webhook tested | ✓/✗ | |
| Soft delete tested | ✓/✗ | |
| Deployed to production | ✓/✗ | |
| Post-deployment validated | ✓/✗ | |

**Deployment Date:** _______________  
**Deployed By:** _______________  
**Verified By:** _______________  

---

## 📞 Support Contacts

- **Database Issues:** Supabase Support
- **Code Issues:** Check logs + FASE1_IMPLEMENTATION_GUIDE.md
- **Rollback:** See Rollback Plan above

---

## 🎉 FASE 1 COMPLETE!

Once all items are checked, FASE 1 is successfully deployed.

Next: Begin FASE 2 (Governance & Permissões)

---

**Deployment Completed:** ✅  
**Date:** 2026-06-24  
**Version:** 1.0
