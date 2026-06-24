export const TASK_STATUS_META = {
  todo:    { label: "A fazer",   tone: "bg-white/5 text-foreground" },
  doing:   { label: "Em curso",  tone: "bg-indigo-500/15 text-indigo-200" },
  blocked: { label: "Bloqueada", tone: "bg-amber-500/15 text-amber-200" },
  done:    { label: "Concluída", tone: "bg-emerald-500/15 text-emerald-200" },
} as const;
export type TaskStatus = keyof typeof TASK_STATUS_META;

export const PRIORITY_META = {
  baixa:   { label: "Baixa",    tone: "bg-white/5 text-muted-foreground" },
  media:   { label: "Média",    tone: "bg-sky-500/15 text-sky-200" },
  alta:    { label: "Alta",     tone: "bg-fuchsia-500/20 text-fuchsia-200" },
  critica: { label: "Crítica",  tone: "bg-red-500/25 text-red-200" },
} as const;
export type TaskPriority = keyof typeof PRIORITY_META;

export const EVENT_TYPE_META = {
  audiencia:   { label: "Audiência",   tone: "from-red-500/30 to-fuchsia-500/30 border-red-400/40" },
  prazo:       { label: "Prazo",        tone: "from-amber-500/30 to-red-500/30 border-amber-400/40" },
  reuniao:     { label: "Reunião",      tone: "from-indigo-500/30 to-violet-500/30 border-indigo-400/40" },
  atendimento: { label: "Atendimento",  tone: "from-emerald-500/30 to-teal-500/30 border-emerald-400/40" },
  bloco:       { label: "Time block",   tone: "from-white/10 to-white/5 border-white/15" },
  outro:       { label: "Outro",        tone: "from-white/10 to-white/5 border-white/15" },
} as const;
export type EventType = keyof typeof EVENT_TYPE_META;

export const PROCESS_STATUS_META = {
  ativo:        { label: "Ativo",        tone: "bg-emerald-500/15 text-emerald-200" },
  suspenso:     { label: "Suspenso",     tone: "bg-amber-500/15 text-amber-200" },
  arquivado:    { label: "Arquivado",    tone: "bg-white/5 text-muted-foreground" },
  sentenciado:  { label: "Sentenciado",  tone: "bg-indigo-500/15 text-indigo-200" },
  recurso:      { label: "Em recurso",   tone: "bg-fuchsia-500/15 text-fuchsia-200" },
} as const;
export type ProcessStatus = keyof typeof PROCESS_STATUS_META;

/** SLA helper — returns { remainingMs, breached, pct, label } */
export function slaState(dueAt: string | null | undefined, status: TaskStatus) {
  if (status === "done" || !dueAt) return null;
  const due = new Date(dueAt).getTime();
  const now = Date.now();
  const diff = due - now;
  const breached = diff < 0;
  const hours = Math.abs(diff) / 36e5;
  const label = breached
    ? hours < 24 ? `Atrasada ${hours.toFixed(0)}h` : `Atrasada ${(hours / 24).toFixed(0)}d`
    : hours < 24 ? `Vence em ${hours.toFixed(0)}h` : `Vence em ${(hours / 24).toFixed(0)}d`;
  return { breached, hours, label };
}
