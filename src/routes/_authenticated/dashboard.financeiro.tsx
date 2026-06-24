import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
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
import { CHART_COLORS, fmtMonth } from "@/lib/dashboards";
import { formatBRL, INSTALLMENT_STATUS_META } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/dashboard/financeiro")({
  component: FinanceiroDashboard,
});

function FinanceiroDashboard() {
  const { data: kpis } = useQuery({
    queryKey: ["office-kpis"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("office_kpis");
      if (error) throw error;
      return data as Record<string, number>;
    },
  });

  const { data: installments = [] } = useQuery({
    queryKey: ["dash-fin-installments"],
    queryFn: async () => {
      const { data } = await supabase
        .from("installments")
        .select("id,amount,due_date,paid_at,status");
      return data ?? [];
    },
  });

  // Monthly series (paid vs forecast) — last 6 months + next 6
  const months: { key: string; label: string; recebido: number; previsto: number; inadimplencia: number }[] = [];
  const now = new Date();
  for (let i = -6; i <= 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: fmtMonth(d),
      recebido: 0,
      previsto: 0,
      inadimplencia: 0,
    });
  }
  installments.forEach((inst: any) => {
    const due = new Date(inst.due_date);
    const key = `${due.getFullYear()}-${due.getMonth()}`;
    const bucket = months.find((m) => m.key === key);
    if (!bucket) return;
    const v = Number(inst.amount);
    if (inst.status === "paga") bucket.recebido += v;
    else if (inst.status === "atrasada") bucket.inadimplencia += v;
    else bucket.previsto += v;
  });

  const byStatus = (["pendente", "paga", "atrasada", "cancelada"] as const).map((s) => ({
    name: INSTALLMENT_STATUS_META[s].label,
    valor: installments
      .filter((i: any) => i.status === s)
      .reduce((sum: number, i: any) => sum + Number(i.amount), 0),
  }));

  const ticketPago = (() => {
    const paid = installments.filter((i: any) => i.status === "paga");
    if (!paid.length) return 0;
    return paid.reduce((s: number, i: any) => s + Number(i.amount), 0) / paid.length;
  })();

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Recebido (30d)" value={formatBRL(kpis?.revenue_paid_30d ?? 0)} accent />
        <Kpi label="Recebido total" value={formatBRL(kpis?.revenue_paid_total ?? 0)} />
        <Kpi label="Inadimplência" value={formatBRL(kpis?.overdue_amount ?? 0)} tone="danger" />
        <Kpi label="Ticket médio" value={formatBRL(ticketPago)} />
      </div>

      <ChartCard title="Fluxo mensal — recebido, previsto e inadimplência">
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={months}>
            <defs>
              <linearGradient id="rec" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.7} />
                <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="prev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a855f7" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="inad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatBRL(v)} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Area name="Recebido" type="monotone" dataKey="recebido" stroke="#34d399" fill="url(#rec)" strokeWidth={2} />
            <Area name="Previsto" type="monotone" dataKey="previsto" stroke="#a855f7" fill="url(#prev)" strokeWidth={2} />
            <Area name="Inadimplência" type="monotone" dataKey="inadimplencia" stroke="#f43f5e" fill="url(#inad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Distribuição por status">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={byStatus} dataKey="valor" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                {byStatus.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatBRL(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Previsão por mês (próximos 6)">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={months.slice(6)}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatBRL(v)} />
              <Bar dataKey="previsto" name="Previsto" fill="#a855f7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}

function Kpi({
  label,
  value,
  accent,
  tone,
}: {
  label: string;
  value: string;
  accent?: boolean;
  tone?: "danger";
}) {
  return (
    <div
      className={`glass rounded-2xl p-5 ${accent ? "neon-border" : ""} ${
        tone === "danger" ? "border border-red-400/40" : ""
      }`}
    >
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

const tooltipStyle = {
  background: "rgba(15,15,25,0.95)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12,
  fontSize: 12,
};
