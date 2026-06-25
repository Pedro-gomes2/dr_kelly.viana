import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Wallet,
  TrendingUp,
  AlertTriangle,
  Plus,
  CheckCircle2,
  FileText,
  Calendar,
  CircleDollarSign,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  BILLING_TYPE_META,
  CONTRACT_STATUS_META,
  INSTALLMENT_STATUS_META,
  formatBRL,
  type BillingType,
} from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro — Dra. Kelly Viana" }] }),
  component: FinanceiroPage,
});

function FinanceiroPage() {
  const qc = useQueryClient();
  const [filterClientId, setFilterClientId] = useState<string>("");

  const { data: clients = [] } = useQuery({
    queryKey: ["clients-lite"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clients")
        .select("id, full_name")
        .eq("is_deleted", false)
        .order("full_name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: kpis } = useQuery({
    queryKey: ["office-kpis"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("office_kpis");
      if (error) throw error;
      return data as Record<string, number>;
    },
  });

  const { data: contracts = [] } = useQuery({
    queryKey: ["contracts", filterClientId],
    queryFn: async () => {
      let query = supabase
        .from("contracts")
        .select("*, clients(full_name)")
        .eq("is_deleted", false);

      if (filterClientId) {
        query = query.eq("client_id", filterClientId);
      }

      const { data, error } = await query.order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: installments = [] } = useQuery({
    queryKey: ["installments", filterClientId],
    queryFn: async () => {
      let query = supabase
        .from("installments")
        .select("*, clients(full_name), contracts(title)")
        .order("due_date", { ascending: true });

      if (filterClientId) {
        query = query.eq("client_id", filterClientId);
      }

      const { data, error } = await query.limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  const markPaid = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("installments")
        .update({ status: "paga", paid_at: new Date().toISOString().slice(0, 10) })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["installments"] });
      qc.invalidateQueries({ queryKey: ["office-kpis"] });
      toast.success("Parcela marcada como paga");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AppShell
      title="Financeiro"
      subtitle="Contratos, parcelas e régua de cobrança"
      actions={<NewContractButton />}
    >
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
      >
        <KpiCard
          icon={<TrendingUp className="h-4 w-4" />}
          label="Faturamento (30d)"
          value={formatBRL(kpis?.revenue_paid_30d)}
          accent
        />
        <KpiCard
          icon={<Wallet className="h-4 w-4" />}
          label="Em aberto"
          value={formatBRL(kpis?.open_amount)}
        />
        <KpiCard
          icon={<AlertTriangle className="h-4 w-4" />}
          label="Em atraso"
          value={formatBRL(kpis?.overdue_amount)}
          danger={Number(kpis?.overdue_amount ?? 0) > 0}
          hint={`${kpis?.overdue_count ?? 0} parcela(s)`}
        />
        <KpiCard
          icon={<CircleDollarSign className="h-4 w-4" />}
          label="Contratado ativo"
          value={formatBRL(kpis?.contracted_value)}
          hint={`${kpis?.active_contracts ?? 0} contrato(s)`}
        />
      </motion.div>

      {/* Filtro por Cliente */}
      <div className="mt-8 flex items-end gap-3">
        <div className="flex-1 max-w-xs">
          <Label htmlFor="filter-client" className="text-xs uppercase tracking-wider text-muted-foreground">
            Filtrar por Cliente
          </Label>
          <Select value={filterClientId} onValueChange={setFilterClientId}>
            <SelectTrigger id="filter-client" className="mt-2">
              <SelectValue placeholder="Todos os clientes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Todos os clientes</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="parcelas" className="mt-6">
        <TabsList className="bg-white/5">
          <TabsTrigger value="parcelas">Régua de Parcelas</TabsTrigger>
          <TabsTrigger value="contratos">Contratos</TabsTrigger>
        </TabsList>

        <TabsContent value="parcelas" className="mt-4">
          <div className="glass overflow-hidden rounded-2xl">
            <table className="w-full text-sm">
              <thead className="border-b border-white/5 bg-white/5 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Vencimento</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Contrato</th>
                  <th className="px-4 py-3">Nº</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {installments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-muted-foreground">
                      Nenhuma parcela cadastrada. Crie um contrato para gerar a régua.
                    </td>
                  </tr>
                )}
                {installments.map((i: any) => {
                  const meta = INSTALLMENT_STATUS_META[i.status as keyof typeof INSTALLMENT_STATUS_META];
                  return (
                    <tr key={i.id} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                      <td className="px-4 py-3 tabular-nums">
                        {new Date(i.due_date).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="px-4 py-3">
                        {i.client_id ? (
                          <Link to="/clients/$id" params={{ id: i.client_id }} className="hover:underline">
                            {i.clients?.full_name ?? "—"}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{i.contracts?.title ?? "—"}</td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">{i.number}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatBRL(i.amount)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] ${meta.tone}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {i.status !== "paga" && i.status !== "cancelada" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-[11px]"
                            onClick={() => markPaid.mutate(i.id)}
                          >
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Receber
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="contratos" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {contracts.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-muted-foreground">
                Nenhum contrato. Use “Novo contrato” para criar.
              </div>
            )}
            {contracts.map((c: any) => {
              const sm = CONTRACT_STATUS_META[c.status as keyof typeof CONTRACT_STATUS_META];
              const bm = BILLING_TYPE_META[c.billing_type as BillingType];
              return (
                <div key={c.id} className="glass rounded-2xl p-4">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{c.title}</div>
                      <Link
                        to="/clients/$id"
                        params={{ id: c.client_id }}
                        className="text-xs text-muted-foreground hover:underline"
                      >
                        {c.clients?.full_name ?? "—"}
                      </Link>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${sm.tone}`}>
                      {sm.label}
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <div className="font-display text-xl font-semibold tabular-nums">
                      {formatBRL(c.total_value)}
                    </div>
                    <span className={`rounded-md px-2 py-0.5 text-[10px] ${bm.tone}`}>{bm.label}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {c.signed_at
                        ? new Date(c.signed_at).toLocaleDateString("pt-BR")
                        : "sem assinatura"}
                    </span>
                    {c.installments_count ? (
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3 w-3" /> {c.installments_count}x
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

function KpiCard({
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
    <div
      className={`glass relative overflow-hidden rounded-2xl p-5 ${accent ? "neon-border" : ""} ${
        danger ? "ring-1 ring-red-400/40" : ""
      }`}
    >
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span
          className={`grid h-6 w-6 place-items-center rounded-md ${
            accent ? "gradient-neon text-white" : danger ? "bg-red-500/20 text-red-200" : "bg-white/5"
          }`}
        >
          {icon}
        </span>
        {label}
      </div>
      <div className="mt-3 font-display text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

function NewContractButton() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const { data: clients = [] } = useQuery({
    queryKey: ["clients-pick"],
    queryFn: async () => {
      const { data } = await supabase
        .from("clients")
        .select("id,full_name")
        .eq("is_deleted", false)
        .order("full_name");
      return data ?? [];
    },
  });

  const [form, setForm] = useState({
    client_id: "",
    title: "",
    billing_type: "entrada_parcelas" as BillingType,
    total_value: "0",
    entry_value: "0",
    installments_count: "12",
    signed_at: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const generated = useMemo(() => {
    const total = Number(form.total_value || 0);
    const entry = Number(form.entry_value || 0);
    const n = Math.max(1, Number(form.installments_count || 1));
    const remaining = Math.max(0, total - entry);
    const each = remaining / n;
    return { each, remaining, n };
  }, [form]);

  const create = useMutation({
    mutationFn: async () => {
      if (!form.client_id) throw new Error("Selecione um cliente");
      if (!form.title.trim()) throw new Error("Informe um título");

      const { data: ct, error } = await supabase
        .from("contracts")
        .insert({
          client_id: form.client_id,
          title: form.title,
          billing_type: form.billing_type,
          total_value: Number(form.total_value || 0),
          entry_value: Number(form.entry_value || 0),
          installments_count: Number(form.installments_count || 1),
          signed_at: form.signed_at,
          notes: form.notes || null,
          status: "ativo",
        })
        .select()
        .single();
      if (error) throw error;

      // Generate installments
      const rows: any[] = [];
      if (Number(form.entry_value || 0) > 0) {
        rows.push({
          contract_id: ct.id,
          client_id: form.client_id,
          number: 0,
          amount: Number(form.entry_value),
          due_date: form.signed_at,
          status: "pendente",
          notes: "Entrada",
        });
      }
      if (form.billing_type === "entrada_parcelas" && generated.remaining > 0) {
        const base = new Date(form.signed_at);
        for (let k = 1; k <= generated.n; k++) {
          const d = new Date(base);
          d.setMonth(d.getMonth() + k);
          rows.push({
            contract_id: ct.id,
            client_id: form.client_id,
            number: k,
            amount: Number(generated.each.toFixed(2)),
            due_date: d.toISOString().slice(0, 10),
            status: "pendente",
          });
        }
      } else if (form.billing_type === "avulso" && Number(form.total_value || 0) > 0 && Number(form.entry_value || 0) === 0) {
        rows.push({
          contract_id: ct.id,
          client_id: form.client_id,
          number: 1,
          amount: Number(form.total_value),
          due_date: form.signed_at,
          status: "pendente",
        });
      }

      if (rows.length > 0) {
        const { error: iErr } = await supabase.from("installments").insert(rows);
        if (iErr) throw iErr;
      }
      return ct;
    },
    onSuccess: () => {
      toast.success("Contrato criado");
      qc.invalidateQueries({ queryKey: ["contracts"] });
      qc.invalidateQueries({ queryKey: ["installments"] });
      qc.invalidateQueries({ queryKey: ["office-kpis"] });
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gradient-neon">
          <Plus className="mr-1 h-3 w-3" /> Novo contrato
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong max-w-xl">
        <DialogHeader>
          <DialogTitle>Novo contrato</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-2">
            <Label>Cliente</Label>
            <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione…" /></SelectTrigger>
              <SelectContent>
                {clients.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Título</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex.: Ação trabalhista — Cliente X" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Tipo de cobrança</Label>
              <Select value={form.billing_type} onValueChange={(v) => setForm({ ...form, billing_type: v as BillingType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(BILLING_TYPE_META).map(([k, m]) => (
                    <SelectItem key={k} value={k}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Assinatura</Label>
              <Input type="date" value={form.signed_at} onChange={(e) => setForm({ ...form, signed_at: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label>Valor total</Label>
              <Input type="number" step="0.01" value={form.total_value} onChange={(e) => setForm({ ...form, total_value: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Entrada</Label>
              <Input type="number" step="0.01" value={form.entry_value} onChange={(e) => setForm({ ...form, entry_value: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Parcelas</Label>
              <Input type="number" min="1" value={form.installments_count} onChange={(e) => setForm({ ...form, installments_count: e.target.value })} />
            </div>
          </div>
          {form.billing_type === "entrada_parcelas" && (
            <div className="rounded-xl bg-white/5 p-3 text-xs text-muted-foreground">
              Régua prevista: <span className="text-foreground">{generated.n}× de {formatBRL(generated.each)}</span>
              {Number(form.entry_value) > 0 && <> + entrada de {formatBRL(form.entry_value)}</>}
            </div>
          )}
          <div className="grid gap-2">
            <Label>Observações</Label>
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <Button onClick={() => create.mutate()} disabled={create.isPending} className="gradient-neon">
            {create.isPending ? "Criando…" : "Criar contrato e gerar parcelas"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
