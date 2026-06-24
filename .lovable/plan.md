A especificação tem ~2.500 linhas e cobre dezenas de módulos. Já estão implementados: CRM + Cliente 360°, Agenda básica, Tarefas + SLA + escalonamento, Processos, Financeiro (contratos/parcelas), Documentos (GED), IA Gerencial, WhatsApp Z-API, Alertas.

Falta muita coisa. Não dá para entregar tudo em um único turno sem comprometer a qualidade. Proponho **6 fases incrementais**, cada uma entregue por completo num turno. Você aprova essa fase, eu implemento, validamos, e seguimos para a próxima.

---

## Fase 1 — Governança, Perfis e Auditoria
Base para tudo que vem depois (sem isso, módulos novos não respeitam permissões).
- Tabela `app_role` + `user_roles` com perfis: `kelly`, `comercial`, `financeiro`, `juridico`, `estagiario`, `recepcao`, `coordenador`.
- Função `has_role()` + reescrita das RLS de todas as tabelas existentes para respeitar perfil (ex.: comercial não vê honorários, jurídico não altera financeiro).
- Tabela `audit_log` (usuário, tabela, registro, ação, antes/depois, timestamp) + triggers genéricos em todas as tabelas operacionais.
- Tela `/equipe` para Kelly gerenciar membros, atribuir perfis e ver log de auditoria filtrável.
- Soft-delete já existente passa a registrar motivo.

## Fase 2 — Painel da Dra. Kelly + Dashboards
Visão executiva exigida pela spec.
- Reformulação de `/dashboard` no formato "Painel da Dra. Kelly": Hoje / Próximos 7 dias / Alertas / Equipe.
- 4 dashboards dedicados: `/dashboard/comercial`, `/dashboard/financeiro`, `/dashboard/operacional`, `/dashboard/equipe` com gráficos (recharts) — conversão, origem, motivos de perda, receita, inadimplência, ticket médio, processos por status, pendências por colaborador, atrasos.
- Produtividade individual (tarefas concluídas/atrasadas, contratos fechados, clientes atendidos, tempo médio resposta).
- Previsão financeira (receita mensal/trimestral/anual com base nas parcelas futuras) + alertas de queda/crescimento.

## Fase 3 — Agenda Avançada + Automação de Eventos
Cumpre toda a seção "Estrutura das Agendas" e "Automações de Agenda".
- Três visões: Mestra (Kelly), Colaborador, Geral.
- Time blocking (bloqueios recorrentes por dia da semana) + tela de aprovação de "encaixe".
- Tipos de evento: audiência, perícia, consulta, reunião, prazo, sustentação, etc.
- Motor de auto-tarefas: ao criar audiência, gera tarefas D-30/D-15/D-7/D-3/D-1; perícia idem; consulta gera lembretes 48h/24h/2h.
- Controle de duplicidade (processo+tipo+data+hora+tribunal).
- Notificação ao envolvido em mudanças de data/local/link.
- Integração Google Calendar bidirecional (OAuth da Kelly + webhook de mudanças). _Requer ativar conector Google — pergunto na hora._

## Fase 4 — Processos Inteligentes + Comunicação com Cliente
- Tabela `process_movements` (data, tipo, texto bruto, tradução IA).
- Captura/cadastro de movimentações: distribuição, contestação, perícia, sentença, recurso, RPV, precatório, etc.
- IA (Lovable AI / Gemini) traduz movimentação técnica → linguagem simples.
- Histórico cronológico no Cliente 360°.
- Relatório mensal automático por cliente (resumo das movimentações do mês + situação atual) com envio agendado (cron mensal) por WhatsApp/e-mail, modo automático ou com aprovação prévia.
- Envio em massa (1 / vários / todos ativos) com agendamento (dia 1, 5, 10, último útil).
- Botão "Enviar atualizações do mês" no Painel da Kelly.
- Integração com tribunais fica como **stub manual** nesta fase (modelo de dados pronto, scraper/API de tribunal não é viável sem definir provedor — DataJud, Escavador, Codilo etc.). Pergunto qual provedor usar.

## Fase 5 — Financeiro Avançado + WhatsApp Financeiro IA
- Honorários de êxito: cadastro de % por contrato, evento de implantação/RPV/precatório dispara cálculo automático.
- Dashboard de honorários (previstos, recebidos, pendentes, RPVs/precatórios aguardando).
- Emissão automática: PIX (chave + QR), boleto (via gateway — preciso saber qual: Asaas/Gerencianet/etc.), recibo PDF, NFS-e (depende da prefeitura — fica como geração de XML padrão ABRASF + envio manual).
- Agenda financeira: cron diário gera lembrete D-5, vencimento D, inadimplência D+5, cobrança crítica D+20, alerta Kelly D+50.
- Importação Excel da planilha atual (upload .xlsx, mapeamento de colunas).
- **WhatsApp Financeiro IA**: webhook do grupo dedicado, ao receber imagem/PDF/áudio, Lovable AI extrai cliente+valor+data, mostra card "Confirmar recebimento?" no painel, ao confirmar baixa parcela. _Requer Z-API com o `phone` do grupo financeiro configurado._

## Fase 6 — Documentos, Contratos e Assinatura
- Controle de documentos pendentes por cliente: checklist (CNIS, PPP, LTCAT, RG, CPF, procuração…), tarefa ativa enquanto pendente, lembrete automático WhatsApp.
- Versionamento de documentos (v1, v2, v3) com diff de metadata e restauração.
- Backup configurável (diário/semanal/mensal — export SQL + arquivos para Storage com retenção).
- Geração de contrato a partir de template (variáveis do cliente/proposta) → PDF.
- Assinatura eletrônica via provedor (D4Sign, Clicksign ou ZapSign). _Pergunto qual; cada um tem API diferente._
- Fluxo: proposta aprovada → contrato gerado → enviado para assinatura → callback do provedor arquiva PDF assinado → cria parcelas financeiras → cria processo placeholder → move lead no CRM para "Contrato Assinado".
- Busca inteligente global (`/buscar` ou ⌘K): índice full-text em clientes, mensagens whatsapp, processos, documentos, movimentações.

---

## Decisões necessárias antes da Fase 1

Para arrancar, preciso confirmar:

1. **Começamos pela Fase 1 (Governança/Perfis)?** É o pré-requisito correto, mas adia funcionalidades visíveis. Alternativa: começar pela Fase 2 (Painel) e fazer governança em paralelo.
2. Tudo bem entregar em 6 turnos sequenciais, ou prefere mesclar/reordenar alguma fase?

Depois de aprovado, vou pedindo as integrações específicas (provedor de tribunal, gateway de boleto, provedor de assinatura, OAuth Google) no início da fase correspondente.
