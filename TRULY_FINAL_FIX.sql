-- Teste: Verificar se a tabela existe
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables
  WHERE table_name = 'audit_trail'
) as table_exists;

-- Se a tabela existe e a policy também, simplesmente ignore
-- O erro é harmless - significa que está tudo criado

-- Próximo passo: Continuar com as outras migrações
-- As migrações 090000, 091000, 100000 já devem estar funcionando
