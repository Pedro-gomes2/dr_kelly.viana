import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { supabase } from "@/integrations/supabase/client";
import { FUNNEL_STAGES, STAGE_LABEL, type LeadStage } from "@/lib/funnel";
import { CHART_COLORS } from "@/lib/dashboards";
import { formatBRL } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/dashboard/comercial")({
  component: ComercialDashboard,
});

function ComercialDashboard() {
  const { data } = useQuery({
    queryKey: ["dash-comercial"],
    queryFn: async () => {
      const { data: leads } = await supabase
        .from("leads")
        .select("stage,origin,loss_reason,estimated_value,created_at")
        .eq("is_deleted", false);
      return leads ?? [];
    },
  });

  const leads = data ?? [];
  const total = leads.length;
  const wonStages: LeadStage[] = [
    "contrato_assinado",
    "documentacao",
    "processo_ativo",
    "cliente_encerrado",
  ];
  const won = leads.filter((l: any) => wonStages.includes(l.stage)).length;
  const conv = total ? (won / total) * 100 : 0;
  const pipeline = leads.reduce((s: number, l: any) => s + Number(l.estimated_value ?? 0), 0);

  const byStage = FUNNEL_STAGES.map((s) => ({
    name: STAGE_LABEL[s.id],
    qtd: leads.filter((l: any) => l.stage === s.id).length,
  }));

  const byOrigin = aggregate(leads, (l: any) => l.origin || "—");
  const byLoss = aggregate(
    leads.filter((l: any) => l.loss_reason),
    (l: any) => l.loss_reason!,
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Leads totais" value={String(total)} />
        <Kpi label="Conversão" value={`${conv.toFixed(1)}%`} accent />
        <Kpi label="Ganhos" value={String(won)} />
        <Kpi label="Pipeline estimado" value={formatBRL(pipeline)} />
      </div>

      <ChartCard title="Funil — distribuição por etapa">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={byStage}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} interval={0} angle={-25} textAnchor="end" height={70} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="qtd" fill="url(#neonGrad)" radius={[6, 6, 0, 0]} />
            <defs>
              <linearGradient id="neonGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Origem dos leads">
          {byOrigin.length === 0 ? (
            <Empty />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={byOrigin} dataKey="qtd" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {byOrigin.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Motivos de perda">
          {byLoss.length === 0 ? (
            <Empty hint="Sem leads perdidos registrados." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={byLoss} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "#94a3b8" }} width={120} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="qtd" fill="#f472b6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function aggregate<T>(items: T[], fn: (t: T) => string) {
  const map = new Map<string, number>();
  items.forEach((i) => {
    const k = fn(i);
    map.set(k, (map.get(k) ?? 0) + 1);
  });
  return Array.from(map.entries()).map(([name, qtd]) => ({ name, qtd }));
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`glass rounded-2xl p-5 ${accent ? "neon-border" : ""}`}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="mb-4 font-display text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Empty({ hint = "Sem dados ainda." }: { hint?: string }) {
  return (
    <div className="grid h-[240px] place-items-center rounded-xl border border-dashed border-white/5 text-xs text-muted-foreground">
      {hint}
    </div>
  );
}

const tooltipStyle = {
  background: "rgba(15,15,25,0.95)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12,
  fontSize: 12,
};
