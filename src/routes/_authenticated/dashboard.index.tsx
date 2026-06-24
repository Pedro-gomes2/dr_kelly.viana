import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  AlarmClock,
  CalendarDays,
  CheckCheck,
  Flame,
  Info,
  KanbanSquare,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { formatBRL } from "@/lib/finance";
import { addDays, endOfDay, startOfDay, fmtDay } from "@/lib/dashboards";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: PainelKelly,
});

function useGreeting() {
  const [g, setG] = useState("Olá");
  useEffect(() => {
    const h = new Date().getHours();
    setG(h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite");
  }, []);
  return g;
}

function PainelKelly() {
  const { user } = useAuth();
  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ??
    user?.email?.split("@")[0];
  const greeting = useGreeting();

  const { data: kpis } = useQuery({
    queryKey: ["office-kpis"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("office_kpis");
      if (error) throw error;
      return data as Record<string, number>;
    },
  });

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="font-display text-3xl font-semibold">
          <span className="neon-text">{greeting}</span>
          {firstName ? `, ${firstName}` : ""}.
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Hoje · próximos 7 dias · alertas · equipe.
        </p>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Kpi
          icon={<Wallet className="h-4 w-4" />}
          label="Receita 30d"
          value={formatBRL(kpis?.revenue_paid_30d ?? 0)}
          accent
        />
        <Kpi
          icon={<TrendingUp className="h-4 w-4" />}
          label="Em aberto"
          value={formatBRL(kpis?.open_amount ?? 0)}
        />
        <Kpi
          icon={<AlertTriangle className="h-4 w-4" />}
          label="Inadimplência"
          value={formatBRL(kpis?.overdue_amount ?? 0)}
          tone={(kpis?.overdue_amount ?? 0) > 0 ? "danger" : undefined}
        />
        <Kpi
          icon={<KanbanSquare className="h-4 w-4" />}
          label="Tarefas atrasadas"
          value={String(kpis?.tasks_overdue ?? 0)}
          tone={(kpis?.tasks_overdue ?? 0) > 0 ? "warning" : undefined}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <HojePanel />
        <ProximosPanel />
        <AlertsPanel />
      </div>

      <div className="mt-6">
        <EquipeQuickPanel />
      </div>
    </>
  );
}

function Kpi({
  icon,
  label,
  value,
  accent,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent?: boolean;
  tone?: "danger" | "warning";
}) {
  const border =
    tone === "danger"
      ? "border-red-400/40"
      : tone === "warning"
      ? "border-amber-400/40"
      : "border-white/5";
  return (
    <div className={`glass relative overflow-hidden rounded-2xl border p-5 ${border} ${accent ? "neon-border" : ""}`}>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span
          className={`grid h-6 w-6 place-items-center rounded-md ${
            accent ? "gradient-neon text-white" : "bg-white/5"
          }`}
        >
          {icon}
        </span>
        {label}
      </div>
      <div className="mt-3 font-display text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function HojePanel() {
  const now = new Date();
  const today0 = startOfDay(now).toISOString();
  const today1 = endOfDay(now).toISOString();

  const { data } = useQuery({
    queryKey: ["dash-hoje"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const [{ data: events }, { data: tasks }, { data: dueInst }] = await Promise.all([
        supabase
          .from("events")
          .select("id,title,starts_at,type")
          .gte("starts_at", today0)
          .lte("starts_at", today1)
          .order("starts_at"),
        supabase
          .from("tasks")
          .select("id,title,due_at,priority,status")
          .neq("status", "done")
          .eq("is_deleted", false)
          .gte("due_at", today0)
          .lte("due_at", today1)
          .order("due_at"),
        supabase
          .from("installments")
          .select("id,amount,due_date,status,clients(full_name)")
          .eq("due_date", today0.slice(0, 10))
          .neq("status", "paga"),
      ]);
      return {
        events: events ?? [],
        tasks: tasks ?? [],
        installments: dueInst ?? [],
      };
    },
  });

  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <CalendarDays className="h-4 w-4 text-fuchsia-300" />
        <h2 className="font-display text-base font-semibold">Hoje</h2>
      </div>
      <Section title="Agenda" empty="Sem eventos hoje.">
        {(data?.events ?? []).map((e: any) => (
          <Row
            key={e.id}
            primary={e.title}
            secondary={new Date(e.starts_at).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          />
        ))}
      </Section>
      <Section title="Tarefas com vencimento" empty="Nada vencendo hoje.">
        {(data?.tasks ?? []).map((t: any) => (
          <Row key={t.id} primary={t.title} secondary={t.priority} />
        ))}
      </Section>
      <Section title="Parcelas a receber" empty="Sem parcelas para hoje.">
        {(data?.installments ?? []).map((i: any) => (
          <Row
            key={i.id}
            primary={i.clients?.full_name ?? "—"}
            secondary={formatBRL(i.amount)}
          />
        ))}
      </Section>
    </div>
  );
}

function ProximosPanel() {
  const now = new Date();
  const start = startOfDay(now).toISOString();
  const end = endOfDay(addDays(now, 7)).toISOString();

  const { data } = useQuery({
    queryKey: ["dash-7d"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const [{ data: events }, { data: tasks }, { data: insts }] = await Promise.all([
        supabase
          .from("events")
          .select("id,title,starts_at,type")
          .gte("starts_at", start)
          .lte("starts_at", end)
          .order("starts_at"),
        supabase
          .from("tasks")
          .select("id,title,due_at,priority")
          .neq("status", "done")
          .eq("is_deleted", false)
          .gte("due_at", start)
          .lte("due_at", end)
          .order("due_at"),
        supabase
          .from("installments")
          .select("id,amount,due_date,clients(full_name)")
          .gte("due_date", start.slice(0, 10))
          .lte("due_date", end.slice(0, 10))
          .neq("status", "paga")
          .order("due_date"),
      ]);
      return { events: events ?? [], tasks: tasks ?? [], insts: insts ?? [] };
    },
  });

  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-cyan-300" />
        <h2 className="font-display text-base font-semibold">Próximos 7 dias</h2>
      </div>
      <Section title={`Audiências e eventos (${data?.events.length ?? 0})`} empty="Agenda livre.">
        {(data?.events ?? []).slice(0, 6).map((e: any) => (
          <Row
            key={e.id}
            primary={e.title}
            secondary={fmtDay(new Date(e.starts_at))}
          />
        ))}
      </Section>
      <Section title={`Tarefas (${data?.tasks.length ?? 0})`} empty="Sem tarefas no horizonte.">
        {(data?.tasks ?? []).slice(0, 6).map((t: any) => (
          <Row
            key={t.id}
            primary={t.title}
            secondary={t.due_at ? fmtDay(new Date(t.due_at)) : "—"}
          />
        ))}
      </Section>
      <Section
        title={`Parcelas a receber (${data?.insts.length ?? 0})`}
        empty="Nenhuma parcela na janela."
      >
        {(data?.insts ?? []).slice(0, 6).map((i: any) => (
          <Row
            key={i.id}
            primary={i.clients?.full_name ?? "—"}
            secondary={`${fmtDay(new Date(i.due_date))} · ${formatBRL(i.amount)}`}
          />
        ))}
      </Section>
    </div>
  );
}

function AlertsPanel() {
  const qc = useQueryClient();
  const { data: alerts = [] } = useQuery({
    queryKey: ["alerts-feed"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("alerts")
        .select("id,kind,severity,title,message,is_read,created_at,task_id,client_id")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      const ids = alerts.filter((a: any) => !a.is_read).map((a: any) => a.id);
      if (ids.length === 0) return;
      const { error } = await supabase
        .from("alerts")
        .update({ is_read: true, read_at: new Date().toISOString() })
        .in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["alerts-feed"] });
      toast.success("Alertas marcados como lidos");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const unread = alerts.filter((a: any) => !a.is_read).length;

  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-fuchsia-300" />
          <h2 className="font-display text-base font-semibold">Alertas</h2>
          {unread > 0 && (
            <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] text-red-200">
              {unread}
            </span>
          )}
        </div>
        {unread > 0 && (
          <Button size="sm" variant="ghost" onClick={() => markAllRead.mutate()} className="h-7 text-[11px]">
            <CheckCheck className="mr-1 h-3 w-3" /> Lidos
          </Button>
        )}
      </div>
      <p className="mb-3 text-[11px] text-muted-foreground">
        Motor escalonador roda a cada 15 min.
      </p>
      <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
        {alerts.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/5 p-6 text-center text-xs text-muted-foreground">
            Tudo limpo.
          </div>
        )}
        {alerts.map((a: any) => {
          const sev = a.severity as "info" | "warning" | "critical";
          const tone =
            sev === "critical"
              ? "border-red-400/40 bg-red-500/10 text-red-100"
              : sev === "warning"
              ? "border-amber-400/40 bg-amber-500/10 text-amber-100"
              : "border-white/10 bg-white/5 text-foreground";
          const Icon = sev === "critical" ? AlertTriangle : sev === "warning" ? AlarmClock : Info;
          return (
            <div
              key={a.id}
              className={`rounded-xl border p-3 text-xs ${tone} ${a.is_read ? "opacity-60" : ""}`}
            >
              <div className="flex items-start gap-2">
                <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium leading-tight">{a.title}</div>
                  {a.message && <div className="mt-0.5 opacity-80">{a.message}</div>}
                  <div className="mt-1 flex items-center gap-2 text-[10px] opacity-70">
                    <span>{new Date(a.created_at).toLocaleString("pt-BR")}</span>
                    {a.task_id && (
                      <Link to="/tasks" className="underline-offset-2 hover:underline">
                        tarefa
                      </Link>
                    )}
                    {a.client_id && (
                      <Link
                        to="/clients/$id"
                        params={{ id: a.client_id }}
                        className="underline-offset-2 hover:underline"
                      >
                        cliente
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EquipeQuickPanel() {
  const { data } = useQuery({
    queryKey: ["dash-equipe"],
    queryFn: async () => {
      const [{ data: profs }, { data: tasks }] = await Promise.all([
        supabase.from("profiles").select("id,full_name"),
        supabase
          .from("tasks")
          .select("id,assigned_to,status,due_at")
          .eq("is_deleted", false),
      ]);
      const byUser = new Map<string, { name: string; abertas: number; atrasadas: number; concluidas: number }>();
      (profs ?? []).forEach((p: any) =>
        byUser.set(p.id, { name: p.full_name ?? "—", abertas: 0, atrasadas: 0, concluidas: 0 }),
      );
      const now = Date.now();
      (tasks ?? []).forEach((t: any) => {
        if (!t.assigned_to) return;
        const e = byUser.get(t.assigned_to) ?? {
          name: "—",
          abertas: 0,
          atrasadas: 0,
          concluidas: 0,
        };
        if (t.status === "done") e.concluidas++;
        else {
          e.abertas++;
          if (t.due_at && new Date(t.due_at).getTime() < now) e.atrasadas++;
        }
        byUser.set(t.assigned_to, e);
      });
      return Array.from(byUser.values())
        .filter((r) => r.abertas + r.concluidas > 0)
        .sort((a, b) => b.abertas - a.abertas);
    },
  });

  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <Users className="h-4 w-4 text-violet-300" />
        <h2 className="font-display text-base font-semibold">Equipe</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="py-2">Colaborador</th>
              <th className="py-2 text-right">Abertas</th>
              <th className="py-2 text-right">Atrasadas</th>
              <th className="py-2 text-right">Concluídas</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((r, i) => (
              <tr key={i} className="border-t border-white/5">
                <td className="py-2">{r.name}</td>
                <td className="py-2 text-right tabular-nums">{r.abertas}</td>
                <td className="py-2 text-right tabular-nums text-red-300">{r.atrasadas}</td>
                <td className="py-2 text-right tabular-nums text-emerald-300">{r.concluidas}</td>
              </tr>
            ))}
            {(data ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-muted-foreground">
                  Sem dados de equipe ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: React.ReactNode;
}) {
  const arr = Array.isArray(children) ? children : [children];
  const hasItems = arr.some((c) => c);
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="space-y-1">
        {hasItems ? (
          children
        ) : (
          <div className="rounded-lg border border-dashed border-white/5 px-2 py-3 text-[11px] text-muted-foreground">
            {empty}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ primary, secondary }: { primary: string; secondary?: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-2 py-1.5 text-xs">
      <span className="truncate">{primary}</span>
      {secondary && <span className="ml-2 shrink-0 text-[10px] text-muted-foreground">{secondary}</span>}
    </div>
  );
}
