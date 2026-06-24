export type LeadStage =
  | "novo_lead"
  | "triagem"
  | "consulta_agendada"
  | "consulta_realizada"
  | "proposta_enviada"
  | "negociacao"
  | "contrato_assinado"
  | "documentacao"
  | "processo_ativo"
  | "cliente_encerrado";

export const FUNNEL_STAGES: { id: LeadStage; label: string; hint: string }[] = [
  { id: "novo_lead", label: "Novo Lead", hint: "Entrada bruta" },
  { id: "triagem", label: "Triagem", hint: "Qualificação inicial" },
  { id: "consulta_agendada", label: "Consulta Agendada", hint: "Aguardando consulta" },
  { id: "consulta_realizada", label: "Consulta Realizada", hint: "Pós-atendimento" },
  { id: "proposta_enviada", label: "Proposta Enviada", hint: "Aguardando resposta" },
  { id: "negociacao", label: "Negociação", hint: "Ajuste de termos" },
  { id: "contrato_assinado", label: "Contrato Assinado", hint: "Cliente fechado" },
  { id: "documentacao", label: "Documentação", hint: "Coleta de docs" },
  { id: "processo_ativo", label: "Processo Ativo", hint: "Em andamento" },
  { id: "cliente_encerrado", label: "Cliente Encerrado", hint: "Caso finalizado" },
];

export const STAGE_LABEL: Record<LeadStage, string> = Object.fromEntries(
  FUNNEL_STAGES.map((s) => [s.id, s.label]),
) as Record<LeadStage, string>;

export const PRIORITY_META: Record<
  "baixa" | "media" | "alta" | "critica",
  { label: string; className: string }
> = {
  baixa: { label: "Baixa", className: "bg-white/5 text-muted-foreground border-white/10" },
  media: { label: "Média", className: "bg-sky-500/10 text-sky-300 border-sky-400/30" },
  alta: { label: "Alta", className: "bg-amber-500/10 text-amber-300 border-amber-400/30" },
  critica: { label: "Crítica", className: "bg-rose-500/15 text-rose-300 border-rose-400/40" },
};
