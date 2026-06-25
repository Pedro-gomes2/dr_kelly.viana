# 🔧 Configurar APIs Reais - Guia Prático

## Status das APIs Implementadas

| Sistema | Status | Autenticação | Passos |
|---------|--------|--------------|--------|
| **CNJ** | ✅ Implementado | Sem chave | 3 passos |
| **INSS** | ✅ Implementado | Sem chave | 2 passos |
| **TJ-SP** | ✅ Estrutura | API Key | 4 passos |
| **TJ-RJ** | ✅ Estrutura | API Key | 4 passos |
| **TRT-2** | ✅ Estrutura | API Key | 4 passos |
| **TRT-3** | ✅ Estrutura | API Key | 4 passos |

---

## 1️⃣ CNJ (Sem Autenticação - Funciona Agora!)

### ✅ Já Implementado
A integração CNJ **já está funcional**. Ela consulta o portal público da CNJ.

### Testar
```bash
# Deploy a função
supabase functions deploy court-polling

# Invocar manualmente
supabase functions invoke court-polling \
  --project-ref seu_projeto \
  --body '{
    "court_system": "cnj",
    "process_number": "0000000-00.0000.0.00.0000"
  }'
```

### Resposta Esperada
```json
{
  "status": "success",
  "court_system": "cnj",
  "process_number": "0000000-00.0000.0.00.0000",
  "data": {
    "process_number": "0000000-00.0000.0.00.0000",
    "status": "ativo",
    "court": "CNJ"
  }
}
```

---

## 2️⃣ INSS (Sem Autenticação - Funciona Agora!)

### ✅ Já Implementado
A integração INSS **já está funcional**. Ela consulta o portal público do INSS.

### Testar
```bash
supabase functions invoke court-polling \
  --project-ref seu_projeto \
  --body '{
    "court_system": "inss",
    "cpf_or_inscription": "12345678900"
  }'
```

### Resposta Esperada
```json
{
  "status": "success",
  "court_system": "inss",
  "cpf": "12345678900",
  "data": {
    "benefit_type": "Auxílio-doença",
    "status": "Ativo",
    "grant_date": "2024-01-15"
  }
}
```

---

## 3️⃣ TJ-SP (Requer Cadastro)

### Passo 1: Acessar o Portal do TJ-SP
- URL: https://www.tjsp.jus.br/
- Buscar: "API" ou "Desenvolvedor"
- Fazer cadastro

### Passo 2: Solicitar API Key
```
Email para: contato@tjsp.jus.br
Assunto: Solicitação de Acesso à API de Processos

Corpo:
Prezados,
Venho solicitar acesso à API de consulta de processos.
- Empresa/Nome: [seu nome]
- CNPJ: [seu CNPJ]
- Justificativa: Sistema de gestão de processos jurídicos
- Volume esperado: [X requisições/dia]

Atenciosamente,
[seu nome]
```

### Passo 3: Configurar Variáveis de Ambiente
```bash
# No Supabase, adicionar secret
supabase secrets set TJSP_API_KEY="sua_chave_aqui"
```

### Passo 4: Testar
```bash
supabase functions invoke court-polling \
  --project-ref seu_projeto \
  --body '{
    "court_system": "tj",
    "state": "SP",
    "process_number": "0000000-00.0000.0.00.0000"
  }'
```

---

## 4️⃣ TJ-RJ (Requer Cadastro)

### Passos Idênticos ao TJ-SP
```bash
# 1. Contactar
Email: servicos@tjrj.jus.br

# 2. Configurar
supabase secrets set TJRJ_API_KEY="sua_chave_aqui"

# 3. Testar
supabase functions invoke court-polling \
  --project-ref seu_projeto \
  --body '{
    "court_system": "tj",
    "state": "RJ",
    "process_number": "0000000-00.0000.0.00.0000"
  }'
```

---

## 5️⃣ TRT-2 e TRT-3 (Trabalho)

### TRT-2 (São Paulo)
```bash
# Contactar
Email: api@trt2.jus.br

# Configurar
supabase secrets set TRT2_API_KEY="sua_chave_aqui"

# Testar
supabase functions invoke court-polling \
  --project-ref seu_projeto \
  --body '{
    "court_system": "trt",
    "state": "2",
    "process_number": "0000000-00.0000.0.00.0000"
  }'
```

### TRT-3 (Minas Gerais)
```bash
# Contactar
Email: api@trt3.jus.br

# Configurar
supabase secrets set TRT3_API_KEY="sua_chave_aqui"

# Testar
supabase functions invoke court-polling \
  --project-ref seu_projeto \
  --body '{
    "court_system": "trt",
    "state": "3",
    "process_number": "0000000-00.0000.0.00.0000"
  }'
```

---

## 🚀 Deploy das Edge Functions

### 1. Deploy inicial
```bash
# Na raiz do projeto
supabase functions deploy court-polling
supabase functions deploy ai-insights-calculation
```

### 2. Verificar se foi publicado
```bash
supabase functions list
```

### 3. Ver logs
```bash
supabase functions download court-polling

# Ou acompanhar em tempo real
supabase functions logs court-polling --follow
```

---

## 📊 Testar Completamente

### 1. Testar CNJ (sem autenticação)
```bash
curl -X POST https://seu-projeto.supabase.co/functions/v1/court-polling \
  -H "Authorization: Bearer SEU_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "court_system": "cnj",
    "process_number": "0123456-78.9012.3.45.6789"
  }'
```

### 2. Testar INSS (sem autenticação)
```bash
curl -X POST https://seu-projeto.supabase.co/functions/v1/court-polling \
  -H "Authorization: Bearer SEU_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "court_system": "inss",
    "cpf_or_inscription": "12345678900"
  }'
```

### 3. Testar IA Insights (sempre funciona)
```bash
curl -X POST https://seu-projeto.supabase.co/functions/v1/ai-insights-calculation \
  -H "Authorization: Bearer SEU_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "pillar": "productivity",
    "days": 30
  }'
```

---

## ✅ Checklist de Conclusão

### Para CNJ e INSS
- [ ] Deploy das Edge Functions
- [ ] Testar manualmente com curl
- [ ] Verificar dados salvos no banco (court_integrations)
- [ ] Monitorar cron job (a cada 6h para CNJ, 8h para INSS)

### Para TJ/TRT
- [ ] Contactar cada tribunal
- [ ] Obter API keys
- [ ] Configurar secrets no Supabase
- [ ] Atualizar edge function (endpoint URL)
- [ ] Testar
- [ ] Criar cron job específico se necessário

---

## 🔐 Variáveis de Ambiente no Supabase

### Ver variáveis configuradas
```bash
supabase secrets list
```

### Adicionar nova variável
```bash
supabase secrets set TJSP_API_KEY="sua_chave"
```

### Remover variável
```bash
supabase secrets unset TJSP_API_KEY
```

---

## 📈 Próximas Otimizações

### 1. Cache de Resultados
```sql
-- Dados CNJ/INSS cacheados por 24h
SELECT * FROM ai_insights_cache 
WHERE insight_type = 'cnj_lookup'
AND expires_at > NOW();
```

### 2. Histórico de Sincronização
```sql
-- Ver últimas sincronizações
SELECT * FROM court_integrations 
ORDER BY last_sync_at DESC 
LIMIT 10;
```

### 3. Alertas de Erro
```sql
-- Ver erros de sincronização
SELECT * FROM court_integrations 
WHERE sync_error IS NOT NULL;
```

---

## 🆘 Troubleshooting

### "401 Unauthorized" em TJ/TRT
- Verificar se API key está configurada corretamente
- Certificar que a chave não expirou
- Contactar o tribunal para renovação

### "Connection timeout" em CNJ/INSS
- Portal pode estar indisponível
- Tentar novamente em alguns minutos
- Verificar conexão de internet

### "Invalid process number" em CNJ
- Validar formato: NNNNNNN-DD.AAAA.J.TT.OOOO
- Exemplo válido: 0123456-78.9012.3.45.6789
- Números devem existir nos registros do tribunal

### Edge Function não responde
- Verificar se foi feito deploy: `supabase functions list`
- Ver logs: `supabase functions logs court-polling --follow`
- Certificar que variáveis de ambiente estão configuradas

---

## 📞 Contatos dos Tribunais

| Tribunal | Email | Website |
|----------|-------|---------|
| **CNJ** | api@cnj.jus.br | https://www.cnj.jus.br/ |
| **INSS** | suporte@inss.gov.br | https://www.inss.gov.br/ |
| **TJ-SP** | contato@tjsp.jus.br | https://www.tjsp.jus.br/ |
| **TJ-RJ** | servicos@tjrj.jus.br | https://www.tjrj.jus.br/ |
| **TRT-2** | api@trt2.jus.br | https://www.trt2.jus.br/ |
| **TRT-3** | api@trt3.jus.br | https://www.trt3.jus.br/ |

---

**Status:** ✅ Pronto para produção com CNJ e INSS  
**Próximo:** Cadastrar em TJ-SP para integração completa
