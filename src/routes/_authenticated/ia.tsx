import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import {
  Sparkles,
  Brain,
  TrendingUp,
  AlertTriangle,
  Users,
  Briefcase,
  Wallet,
  Activity,
  FileText,
  KanbanSquare,
  ListTodo,
  Scale,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL } from "@/lib/finance";
import { generateInsights } from "@/lib/insights.functions";

export const Route = createFileRoute("/_authenticated/ia")({
  head: () => ({ meta: [{ title: "IA Gerencial — Dra. Kelly Viana" }] }),
  component: IaPage,
});

function IaPage() {
  const qc = useQueryClient();
  const runFn = useServerFn(generateInsights);

  const { data: kpis } = useQuery({
    queryKey: ["office-kpis"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("office_kpis");
      if (error) throw error;
      return data as Record<string, number>;
    },
  });

  const { data: insights = [] } = useQuery({
    queryKey: ["insights"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("insights")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });

  const run = useMutation({
    mutationFn: async () => runFn(),
    onSuccess: (res: any) => {
      toast.success(res?.source === "ai" ? "Insights gerados pela IA" : "Insights heurísticos gerados");
      qc.invalidateQueries({ queryKey: ["insights"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const convRate =
    kpis?.leads_total && kpis.leads_total > 0
      ? ((kpis.leads_won ?? 0) / kpis.leads_total) * 100
      : 0;

  return (
    <AppShell
      title="IA Gerencial"
      subtitle="Copiloto executivo da Dra. Kelly — KPIs consolidados e insights acionáveis"
      actions={
        <Button size="sm" className="gradient-neon" onClick={() => run.mutate()} disabled={run.isPending}>
          <Sparkles className="mr-1 h-3 w-3" />
          {run.isPending ? "Gerando…" : "Gerar insights"}
        </Button>
      }
    >
      {/* KPI Grid */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-3 md:grid-cols-3 lg:grid-cols-6"
      >
        <Kpi icon={<Wallet className="h-4 w-4" />} label="Faturado 30d" value={formatBRL(kpis?.revenue_paid_30d)} accent />
        <Kpi icon={<TrendingUp className="h-4 w-4" />} label="Em aberto" value={formatBRL(kpis?.open_amount)} />
        <Kpi icon={<AlertTriangle className="h-4 w-4" />} label="Em atraso" value={formatBRL(kpis?.overdue_amount)} danger={Number(kpis?.overdue_amount ?? 0) > 0} />
        <Kpi icon={<Users className="h-4 w-4" />} label="Clientes" value={String(kpis?.clients_total ?? 0)} />
        <Kpi icon={<KanbanSquare className="h-4 w-4" />} label="Leads" value={String(kpis?.leads_total ?? 0)} hint={`${convRate.toFixed(0)}% conv.`} />
        <Kpi icon={<Briefcase className="h-4 w-4" />} label="Contratos ativos" value={String(kpis?.active_contracts ?? 0)} hint={formatBRL(kpis?.contracted_value)} />
        <Kpi icon={<Scale className="h-4 w-4" />} label="Processos" value={String(kpis?.processes_active ?? 0)} />
        <Kpi icon={<ListTodo className="h-4 w-4" />} label="Tarefas abertas" value={String(kpis?.tasks_open ?? 0)} hint={`${kpis?.tasks_overdue ?? 0} atrasadas`} />
        <Kpi icon={<FileText className="h-4 w-4" />} label="Docs no GED" value={String(kpis?.documents_total ?? 0)} />
        <Kpi icon={<Activity className="h-4 w-4" />} label="SLA OK" value={`${Math.max(0, (kpis?.tasks_open ?? 0) - (kpis?.tasks_overdue ?? 0))}`} />
        <Kpi icon={<Brain className="h-4 w-4" />} label="Insights gerados" value={String(insights.length)} />
        <Kpi icon={<TrendingUp className="h-4 w-4" />} label="Conversão" value={`${convRate.toFixed(1)}%`} />
      </motion.div>

      {/* Insights feed */}
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="glass rounded-2xl p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-fuchsia-300" />
              <h2 className="font-display text-lg font-semibold">Últimos insights</h2>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Gerado por Lovable AI (Gemini 2.5 Flash) · fallback heurístico se IA indisponível
            </p>
          </div>

          {insights.length === 0 && (
            <div className="rounded-xl border border-dashed border-white/10 p-10 text-center text-sm text-muted-foreground">
              <Brain className="mx-auto mb-2 h-6 w-6 opacity-50" />
              Clique em <strong>Gerar insights</strong> para que a IA analise os KPIs e sugira ações.
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {insights.map((i: any) => {
              const tone =
                i.severity === "critical"
                  ? "border-red-400/40 bg-red-500/10"
                  : i.severity === "warning"
                  ? "border-amber-400/40 bg-amber-500/10"
                  : "border-white/10 bg-white/5";
              const Icon =
                i.kind === "financeiro"
                  ? Wallet
                  : i.kind === "operacional"
                  ? Activity
                  : i.kind === "produtividade"
                  ? ListTodo
                  : i.kind === "risco"
                  ? AlertTriangle
                  : TrendingUp;
              return (
                <div key={i.id} className={`rounded-xl border p-4 ${tone}`}>
                  <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                    <Icon className="h-3 w-3" />
                    {i.kind}
                  </div>
                  <div className="font-medium">{i.title}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{i.content}</div>
                  <div className="mt-2 text-[10px] text-muted-foreground/70">
                    {new Date(i.created_at).toLocaleString("pt-BR")} · {i.generated_by}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Kpi({
  icon,
  label,
  value,
  accent,
  danger,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent?: boolean;
  danger?: boolean;
  hint?: string;
}) {
  return (
    <div className={`glass relative overflow-hidden rounded-2xl p-4 ${accent ? "neon-border" : ""} ${danger ? "ring-1 ring-red-400/40" : ""}`}>
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className={`grid h-5 w-5 place-items-center rounded-md ${accent ? "gradient-neon text-white" : danger ? "bg-red-500/20 text-red-200" : "bg-white/5"}`}>
          {icon}
        </span>
        {label}
      </div>
      <div className="mt-2 font-display text-lg font-semibold tabular-nums">{value}</div>
      {hint && <div className="text-[10px] text-muted-foreground">{hint}</div>}
    </div>
  );
}
