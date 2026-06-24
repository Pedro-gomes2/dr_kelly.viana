export const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 2,
});

export const formatBRL = (n: number | string | null | undefined) =>
  BRL.format(Number(n ?? 0));

export const INSTALLMENT_STATUS_META = {
  pendente:  { label: "Pendente",  tone: "bg-sky-500/15 text-sky-200 border-sky-400/30" },
  paga:      { label: "Paga",      tone: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30" },
  atrasada:  { label: "Atrasada",  tone: "bg-red-500/20 text-red-200 border-red-400/40" },
  cancelada: { label: "Cancelada", tone: "bg-white/5 text-muted-foreground border-white/10" },
} as const;
export type InstallmentStatus = keyof typeof INSTALLMENT_STATUS_META;

export const BILLING_TYPE_META = {
  avulso:            { label: "Avulso",                tone: "bg-white/5 text-muted-foreground" },
  entrada_parcelas:  { label: "Entrada + Parcelas",    tone: "bg-indigo-500/15 text-indigo-200" },
  recorrente:        { label: "Recorrente",            tone: "bg-violet-500/15 text-violet-200" },
  exito:             { label: "Honorário de êxito",    tone: "bg-fuchsia-500/15 text-fuchsia-200" },
} as const;
export type BillingType = keyof typeof BILLING_TYPE_META;

export const CONTRACT_STATUS_META = {
  rascunho:   { label: "Rascunho",   tone: "bg-white/5 text-muted-foreground" },
  ativo:      { label: "Ativo",      tone: "bg-emerald-500/15 text-emerald-200" },
  suspenso:   { label: "Suspenso",   tone: "bg-amber-500/15 text-amber-200" },
  concluido:  { label: "Concluído",  tone: "bg-indigo-500/15 text-indigo-200" },
  cancelado:  { label: "Cancelado",  tone: "bg-red-500/20 text-red-200" },
} as const;
export type ContractStatus = keyof typeof CONTRACT_STATUS_META;

export const DOC_CATEGORY_META = {
  contrato:    { label: "Contrato",        tone: "bg-indigo-500/15 text-indigo-200" },
  procuracao:  { label: "Procuração",      tone: "bg-violet-500/15 text-violet-200" },
  rg_cpf:      { label: "RG / CPF",        tone: "bg-sky-500/15 text-sky-200" },
  comprovante: { label: "Comprovante",     tone: "bg-emerald-500/15 text-emerald-200" },
  peticao:     { label: "Petição",         tone: "bg-fuchsia-500/15 text-fuchsia-200" },
  decisao:     { label: "Decisão",         tone: "bg-amber-500/15 text-amber-200" },
  laudo:       { label: "Laudo / Perícia", tone: "bg-rose-500/15 text-rose-200" },
  financeiro:  { label: "Financeiro",      tone: "bg-teal-500/15 text-teal-200" },
  outro:       { label: "Outro",           tone: "bg-white/5 text-muted-foreground" },
} as const;
export type DocCategory = keyof typeof DOC_CATEGORY_META;
