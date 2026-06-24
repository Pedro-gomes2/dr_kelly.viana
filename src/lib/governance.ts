export const ROLE_META: Record<string, { label: string; tone: string; desc: string }> = {
  kelly: { label: "Dra. Kelly", tone: "from-fuchsia-500 to-violet-500", desc: "Acesso total ao sistema" },
  super_admin: { label: "Super Admin", tone: "from-fuchsia-500 to-violet-500", desc: "Acesso total ao sistema" },
  coordenador: { label: "Coordenador", tone: "from-sky-500 to-cyan-500", desc: "Gestão da equipe e operação" },
  supervisor: { label: "Supervisor", tone: "from-sky-500 to-cyan-500", desc: "Supervisão operacional" },
  comercial: { label: "Comercial", tone: "from-emerald-500 to-teal-500", desc: "Funil, propostas e atendimento" },
  financeiro: { label: "Financeiro", tone: "from-amber-500 to-orange-500", desc: "Contratos, parcelas e cobranças" },
  juridico: { label: "Jurídico", tone: "from-indigo-500 to-blue-500", desc: "Processos, prazos e peças" },
  estagiario: { label: "Estagiário", tone: "from-slate-500 to-zinc-500", desc: "Apoio operacional" },
  recepcao: { label: "Recepção", tone: "from-pink-500 to-rose-500", desc: "Atendimento e agenda" },
};

export const ASSIGNABLE_ROLES = [
  "kelly",
  "coordenador",
  "supervisor",
  "comercial",
  "financeiro",
  "juridico",
  "estagiario",
  "recepcao",
] as const;

export const TABLE_LABELS: Record<string, string> = {
  clients: "Cliente",
  leads: "Lead",
  processes: "Processo",
  tasks: "Tarefa",
  events: "Evento",
  contracts: "Contrato",
  installments: "Parcela",
  documents: "Documento",
  whatsapp_messages: "WhatsApp",
  client_notes: "Nota",
  user_roles: "Papel",
};

export const ACTION_META: Record<string, { label: string; tone: string }> = {
  INSERT: { label: "Criação", tone: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30" },
  UPDATE: { label: "Edição", tone: "bg-sky-500/10 text-sky-300 ring-sky-500/30" },
  DELETE: { label: "Remoção", tone: "bg-rose-500/10 text-rose-300 ring-rose-500/30" },
};
