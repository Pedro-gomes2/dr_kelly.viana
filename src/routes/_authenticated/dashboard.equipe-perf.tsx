import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard/equipe-perf")({
  component: EquipeDashboard,
});

function EquipeDashboard() {
  const { data } = useQuery({
    queryKey: ["dash-equipe-perf"],
    queryFn: async () => {
      const [{ data: profs }, { data: tasks }, { data: leads }, { data: contracts }] =
        await Promise.all([
          supabase.from("profiles").select("id,full_name"),
          supabase
            .from("tasks")
            .select("assigned_to,status,due_at,completed_at,created_at")
            .eq("is_deleted", false),
          supabase
            .from("leads")
            .select("assigned_to,stage")
            .eq("is_deleted", false),
          supabase
            .from("contracts")
            .select("created_by,status,total_value,created_at")
            .eq("is_deleted", false),
        ]);

      const profMap = new Map<string, string>(
        (profs ?? []).map((p: any) => [p.id, p.full_name ?? "—"]),
      );

      type Row = {
        id: string;
        name: string;
        tarefasConcluidas: number;
        tarefasAtrasadas: number;
        tarefasAbertas: number;
        respostaMediaH: number;
        leadsAtivos: number;
        contratos: number;
        valorContratado: number;
      };
      const rows = new Map<string, Row>();
      const ensure = (id: string): Row => {
        let r = rows.get(id);
        if (!r) {
          r = {
            id,
            name: profMap.get(id) ?? "—",
            tarefasConcluidas: 0,
            tarefasAtrasadas: 0,
            tarefasAbertas: 0,
            respostaMediaH: 0,
            leadsAtivos: 0,
            contratos: 0,
            valorContratado: 0,
          };
          rows.set(id, r);
        }
        return r;
      };

      const responseSum = new Map<string, { sum: number; n: number }>();
      const now = Date.now();
      (tasks ?? []).forEach((t: any) => {
        if (!t.assigned_to) return;
        const r = ensure(t.assigned_to);
        if (t.status === "done") {
          r.tarefasConcluidas++;
          if (t.completed_at && t.created_at) {
            const diffH = (new Date(t.completed_at).getTime() - new Date(t.created_at).getTime()) / 36e5;
            const e = responseSum.get(t.assigned_to) ?? { sum: 0, n: 0 };
            e.sum += diffH;
            e.n++;
            responseSum.set(t.assigned_to, e);
          }
        } else {
          r.tarefasAbertas++;
          if (t.due_at && new Date(t.due_at).getTime() < now) r.tarefasAtrasadas++;
        }
      });
      (leads ?? []).forEach((l: any) => {
        if (!l.assigned_to) return;
        const r = ensure(l.assigned_to);
        if (l.stage !== "cliente_encerrado") r.leadsAtivos++;
      });
      (contracts ?? []).forEach((c: any) => {
        if (!c.created_by) return;
        const r = ensure(c.created_by);
        r.contratos++;
        r.valorContratado += Number(c.total_value ?? 0);
      });
      responseSum.forEach((v, k) => {
        const r = rows.get(k);
        if (r) r.respostaMediaH = v.n ? v.sum / v.n : 0;
      });

      return Array.from(rows.values()).sort((a, b) => b.tarefasConcluidas - a.tarefasConcluidas);
    },
  });

  const rows = data ?? [];
  const chartData = rows.map((r) => ({
    name: r.name.split(" ")[0],
    Concluídas: r.tarefasConcluidas,
    Abertas: r.tarefasAbertas,
    Atrasadas: r.tarefasAtrasadas,
  }));

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-5">
        <h3 className="mb-4 font-display text-sm font-semibold">Produtividade por colaborador</h3>
        {rows.length === 0 ? (
          <div className="grid h-40 place-items-center text-xs text-muted-foreground">
            Sem dados de equipe ainda.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Concluídas" fill="#34d399" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Abertas" fill="#a855f7" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Atrasadas" fill="#f43f5e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="glass rounded-2xl p-5">
        <h3 className="mb-4 font-display text-sm font-semibold">Quadro detalhado</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-2">Colaborador</th>
                <th className="py-2 text-right">Concluídas</th>
                <th className="py-2 text-right">Abertas</th>
                <th className="py-2 text-right">Atrasadas</th>
                <th className="py-2 text-right">Resp. média</th>
                <th className="py-2 text-right">Leads ativos</th>
                <th className="py-2 text-right">Contratos</th>
                <th className="py-2 text-right">Valor contratado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-white/5">
                  <td className="py-2">{r.name}</td>
                  <td className="py-2 text-right tabular-nums text-emerald-300">{r.tarefasConcluidas}</td>
                  <td className="py-2 text-right tabular-nums">{r.tarefasAbertas}</td>
                  <td className="py-2 text-right tabular-nums text-red-300">{r.tarefasAtrasadas}</td>
                  <td className="py-2 text-right tabular-nums">
                    {r.respostaMediaH > 0 ? `${r.respostaMediaH.toFixed(1)}h` : "—"}
                  </td>
                  <td className="py-2 text-right tabular-nums">{r.leadsAtivos}</td>
                  <td className="py-2 text-right tabular-nums">{r.contratos}</td>
                  <td className="py-2 text-right tabular-nums">
                    {r.valorContratado.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                      maximumFractionDigits: 0,
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const tooltipStyle = {
  background: "rgba(15,15,25,0.95)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12,
  fontSize: 12,
};
