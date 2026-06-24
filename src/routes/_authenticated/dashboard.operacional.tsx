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
import { CHART_COLORS } from "@/lib/dashboards";
import { PROCESS_STATUS_META, TASK_STATUS_META, PRIORITY_META } from "@/lib/operational";

export const Route = createFileRoute("/_authenticated/dashboard/operacional")({
  component: OperacionalDashboard,
});

function OperacionalDashboard() {
  const { data } = useQuery({
    queryKey: ["dash-operacional"],
    queryFn: async () => {
      const [{ data: tasks }, { data: processes }, { data: events }] = await Promise.all([
        supabase.from("tasks").select("status,priority,due_at").eq("is_deleted", false),
        supabase.from("processes").select("status").eq("is_deleted", false),
        supabase.from("events").select("type,starts_at"),
      ]);
      return { tasks: tasks ?? [], processes: processes ?? [], events: events ?? [] };
    },
  });

  const tasks = data?.tasks ?? [];
  const processes = data?.processes ?? [];
  const events = data?.events ?? [];

  const tasksByStatus = (["todo", "doing", "blocked", "done"] as const).map((s) => ({
    name: TASK_STATUS_META[s].label,
    qtd: tasks.filter((t: any) => t.status === s).length,
  }));
  const tasksByPriority = (["baixa", "media", "alta", "critica"] as const).map((p) => ({
    name: PRIORITY_META[p].label,
    qtd: tasks.filter((t: any) => t.priority === p && t.status !== "done").length,
  }));
  const procsByStatus = (
    Object.keys(PROCESS_STATUS_META) as (keyof typeof PROCESS_STATUS_META)[]
  ).map((s) => ({
    name: PROCESS_STATUS_META[s].label,
    qtd: processes.filter((p: any) => p.status === s).length,
  }));

  // Events per week (last 12 weeks)
  const now = new Date();
  const weeks: { label: string; qtd: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const start = new Date(now);
    start.setDate(start.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const qtd = events.filter((e: any) => {
      const d = new Date(e.starts_at);
      return d >= start && d < end;
    }).length;
    weeks.push({ label: start.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), qtd });
  }

  const totalOpen = tasks.filter((t: any) => t.status !== "done").length;
  const overdue = tasks.filter(
    (t: any) => t.status !== "done" && t.due_at && new Date(t.due_at).getTime() < Date.now(),
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Tarefas abertas" value={String(totalOpen)} accent />
        <Kpi label="SLA estourado" value={String(overdue)} tone="danger" />
        <Kpi label="Processos ativos" value={String(processes.filter((p: any) => p.status === "ativo").length)} />
        <Kpi label="Eventos (12 sem)" value={String(events.length)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Tarefas por status">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={tasksByStatus}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="qtd" fill="#22d3ee" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Tarefas abertas por prioridade">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={tasksByPriority} dataKey="qtd" nameKey="name" innerRadius={50} outerRadius={95} paddingAngle={3}>
                {tasksByPriority.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Processos por status">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={procsByStatus} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "#94a3b8" }} width={110} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="qtd" fill="#a855f7" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Eventos por semana (12 sem)">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={weeks}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="qtd" fill="#ec4899" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}

function Kpi({ label, value, accent, tone }: { label: string; value: string; accent?: boolean; tone?: "danger" }) {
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
