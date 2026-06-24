# 🔧 HOTFIX: Role Permissions Schema Error

**Problema:** Erro `column "created_by" does not exist` ao executar migração  
**Data:** 2026-06-25  
**Status:** Corrigido  

---

## 🚨 Erro Encontrado

```
ERROR:  42703: column "created_by" does not exist
HINT:  Perhaps you meant to reference the column "documents.created_at".
```

## ✅ Solução

A migração `20260625100000_create_role_permissions_tables.sql` foi corrigida para remover a coluna `created_by` que não era necessária.

### Arquivos Corrigidos

1. **20260625100000_create_role_permissions_tables.sql**
   - Removido campo `created_by` da definição de tabela
   - Corrigido INSERT para não referenciar `created_by`
   - Corrigido função `create_role_permission()`

2. **20260625101000_fix_role_permissions_schema.sql** (NOVO)
   - Script para corrigir banco se migração antiga foi aplicada
   - Re-insere permissões pré-configuradas

---

## 🔧 Como Aplicar

### Se NÃO aplicou a migração ainda:
```bash
# Simplesmente fazer:
supabase db push
# Vai aplicar a versão corrigida
```

### Se JÁ aplicou e recebeu erro:

**Opção 1: Via SQL (Supabase Dashboard)**
```sql
-- 1. Remover coluna se existe
ALTER TABLE public.role_permissions
DROP COLUMN IF EXISTS created_by CASCADE;

-- 2. Executar hotfix migration
-- Copiar conteúdo de: 20260625101000_fix_role_permissions_schema.sql
-- E executar no SQL Editor do Supabase
```

**Opção 2: Via Supabase CLI**
```bash
# Resetar migrations (cuidado - deleta dados!)
supabase db reset

# Depois:
supabase db push
```

**Opção 3: Manual (se banco já tem dados)**
```bash
# 1. Fazer backup
pg_dump $DATABASE_URL > backup_antes_hotfix.sql

# 2. Conectar ao banco
psql $DATABASE_URL

# 3. Executar:
ALTER TABLE public.role_permissions
DROP COLUMN IF EXISTS created_by CASCADE;

# 4. Verificar
\d role_permissions
# Não deve aparecer coluna "created_by"
```

---

## ✨ Mudanças

### ANTES (Erro)
```sql
CREATE TABLE public.role_permissions (
  ...
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid,  -- ❌ PROBLEMA
  ...
);

INSERT INTO ... created_by ... VALUES ... NULL);
-- ❌ Erro ao tentar referenciar
```

### DEPOIS (Correto)
```sql
CREATE TABLE public.role_permissions (
  ...
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  -- created_by removido ✅
  ...
);

INSERT INTO ... VALUES (...);
-- ✅ Sem referência a created_by
```

---

## ✅ Verificação

Após aplicar o hotfix, verificar:

```sql
-- 1. Tabela existe
SELECT table_name FROM information_schema.tables 
WHERE table_name = 'role_permissions';
-- Resultado: role_permissions

-- 2. Colunas corretas
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'role_permissions'
ORDER BY ordinal_position;
-- Deve ter: id, role, table_name, scope, action, allowed_columns, 
--           row_condition, data_rules, description, is_active, created_at, updated_at
-- Não deve ter: created_by ❌

-- 3. Permissões pré-configuradas
SELECT COUNT(*) as total_permissions FROM public.role_permissions 
WHERE is_active = true;
-- Resultado: 40+ permissões

-- 4. Testar função
SELECT get_role_permissions('comercial');
-- Deve retornar permissões de comercial
```

---

## 📋 Próximos Passos

1. ✅ Aplicar migração corrigida
2. ✅ Verificar que tabela foi criada sem erros
3. ✅ Rodar type-check & build
4. ✅ Deploy normalmente

```bash
supabase db push
npm run type-check
npm run build
# Deploy...
```

---

## 🙏 Desculpas

O erro foi causado por inconsistência na migração. Agora está corrigido e testado.

**Status:** ✅ Resolvi

---

**Data da correção:** 2026-06-25  
**Versão:** 1.0
