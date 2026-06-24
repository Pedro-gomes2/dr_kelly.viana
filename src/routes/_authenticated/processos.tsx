import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight, Plus, Scale, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { PROCESS_STATUS_META, type ProcessStatus } from "@/lib/operational";
import { EditDialogButton, type EditFieldConfig } from "@/components/EditDialog";

export const Route = createFileRoute("/_authenticated/processos")({
  head: () => ({ meta: [{ title: "Processos — Escritório Dra. Kelly Viana" }] }),
  component: ProcessesPage,
});

type Proc = {
  id: string; cnj_number: string | null; internal_number: string | null;
  area: string | null; court: string | null; jurisdiction: string | null;
  adverse_party: string | null; case_value: number | null;
  status: ProcessStatus; distribution_date: string | null;
  client_id: string | null; notes: string | null; created_at: string;
};
type ClientLite = { id: string; full_name: string };

function ProcessesPage() {
  const [q, setQ] = useState("");
  const { data: processes = [] } = useQuery<Proc[]>({
    queryKey: ["processes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("processes").select("*").eq("is_deleted", false).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Proc[];
    },
  });
  const { data: clients = [] } = useQuery<ClientLite[]>({
    queryKey: ["clients-lite"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("id,full_name").eq("is_deleted", false).order("full_name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const clientById = new Map(clients.map((c) => [c.id, c.full_name]));
  const filtered = processes.filter((p) =>
    [p.cnj_number, p.internal_number, p.area, p.court, p.adverse_party, p.client_id ? clientById.get(p.client_id) : null]
      .join(" ").toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <AppShell
      title="Processos"
      subtitle="Acervo jurídico unificado · CNJ, área, tribunal, parte adversa"
      actions={<NewProcessDialog clients={clients} />}
    >
      <div className="mb-4 flex items-center gap-2">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por CNJ, cliente, parte adversa..." value={q} onChange={(e) => setQ(e.target.value)} className="border-white/10 bg-white/5 pl-9" />
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} processo(s)</span>
      </div>

      <div className="glass overflow-hidden rounded-2xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 font-medium">Processo</th>
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">Área / Vara</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Valor</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="p-10 text-center text-sm text-muted-foreground">Nenhum processo cadastrado ainda.</td></tr>
            )}
            {filtered.map((p) => {
              const meta = PROCESS_STATUS_META[p.status];
              return (
                <tr key={p.id} className="group border-b border-white/[0.04] last:border-0 transition hover:bg-white/[0.03]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Scale className="h-3.5 w-3.5 text-muted-foreground" />
                      <div>
                        <div className="font-medium tabular-nums">{p.cnj_number || p.internal_number || "—"}</div>
                        {p.adverse_party && <div className="text-[11px] text-muted-foreground">vs. {p.adverse_party}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {p.client_id ? (
                      <Link to="/clients/$id" params={{ id: p.client_id }} className="text-fuchsia-300/90 hover:text-fuchsia-200">
                        {clientById.get(p.client_id) ?? "—"}
                      </Link>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{[p.area, p.court].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="px-4 py-3"><span className={`rounded px-2 py-0.5 text-[10px] ${meta.tone}`}>{meta.label}</span></td>
                  <td className="px-4 py-3 text-right tabular-nums text-emerald-300/80">
                    {p.case_value != null ? `R$ ${Number(p.case_value).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "—"}
                  </td>
                  <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                    <ProcessEditButton process={p} />
                    {p.client_id && (
                      <Link to="/clients/$id" params={{ id: p.client_id }} className="inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-fuchsia-300">
                        Cliente 360° <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}

function NewProcessDialog({ clients }: { clients: ClientLite[] }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    cnj_number: "", internal_number: "", client_id: "",
    area: "", court: "", jurisdiction: "", adverse_party: "",
    case_value: "", status: "ativo" as ProcessStatus, distribution_date: "", notes: "",
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem sessão");
      const { error } = await supabase.from("processes").insert({
        cnj_number: form.cnj_number || null,
        internal_number: form.internal_number || null,
        client_id: form.client_id || null,
        area: form.area || null,
        court: form.court || null,
        jurisdiction: form.jurisdiction || null,
        adverse_party: form.adverse_party || null,
        case_value: form.case_value ? Number(form.case_value) : null,
        status: form.status,
        distribution_date: form.distribution_date || null,
        notes: form.notes || null,
        created_by: u.user.id,
        responsible_id: u.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Processo cadastrado");
      qc.invalidateQueries({ queryKey: ["processes"] });
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="mr-1.5 h-4 w-4" /> Novo processo
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong border-white/10 sm:max-w-xl">
        <DialogHeader><DialogTitle className="font-display"><span className="neon-text">Novo processo</span></DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nº CNJ"><Input value={form.cnj_number} onChange={(e) => setForm({ ...form, cnj_number: e.target.value })} className="border-white/10 bg-white/5" /></Field>
            <Field label="Nº interno"><Input value={form.internal_number} onChange={(e) => setForm({ ...form, internal_number: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
          <Field label="Cliente">
            <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
              <SelectTrigger className="border-white/10 bg-white/5"><SelectValue placeholder="Vincular cliente" /></SelectTrigger>
              <SelectContent>
                {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Área"><Input placeholder="Previdenciário..." value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="border-white/10 bg-white/5" /></Field>
            <Field label="Tribunal / Vara"><Input value={form.court} onChange={(e) => setForm({ ...form, court: e.target.value })} className="border-white/10 bg-white/5" /></Field>
            <Field label="Comarca"><Input value={form.jurisdiction} onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Parte adversa"><Input value={form.adverse_party} onChange={(e) => setForm({ ...form, adverse_party: e.target.value })} className="border-white/10 bg-white/5" /></Field>
            <Field label="Valor da causa"><Input type="number" step="0.01" value={form.case_value} onChange={(e) => setForm({ ...form, case_value: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Status">
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as ProcessStatus })}>
                <SelectTrigger className="border-white/10 bg-white/5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(PROCESS_STATUS_META) as ProcessStatus[]).map((k) => (
                    <SelectItem key={k} value={k}>{PROCESS_STATUS_META[k].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Distribuição"><Input type="date" value={form.distribution_date} onChange={(e) => setForm({ ...form, distribution_date: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
          <Field label="Observações"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="border-white/10 bg-white/5 min-h-16" /></Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={create.isPending} className="gradient-neon text-white neon-glow hover:brightness-110">
              {create.isPending ? "Salvando..." : "Cadastrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProcessEditButton({ process }: { process: Proc }) {
  const { data: clients = [] } = useQuery<ClientLite[]>({
    queryKey: ["clients-lite"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("id,full_name").eq("is_deleted", false).order("full_name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const editFields: EditFieldConfig[] = [
    { name: "cnj_number", label: "Nº CNJ", type: "text" },
    { name: "internal_number", label: "Nº Interno", type: "text" },
    {
      name: "client_id",
      label: "Cliente",
      type: "select",
      options: clients.map((c) => ({ value: c.id, label: c.full_name })),
    },
    { name: "area", label: "Área", type: "text", placeholder: "Ex: Previdenciário" },
    { name: "court", label: "Tribunal / Vara", type: "text" },
    { name: "jurisdiction", label: "Comarca", type: "text" },
    { name: "adverse_party", label: "Parte Adversa", type: "text" },
    { name: "case_value", label: "Valor da Causa", type: "number" },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: (Object.keys(PROCESS_STATUS_META) as ProcessStatus[]).map((k) => ({
        value: k,
        label: PROCESS_STATUS_META[k].label,
      })),
    },
    { name: "distribution_date", label: "Distribuição", type: "date" },
    { name: "next_deadline", label: "Próximo Prazo", type: "date" },
    { name: "notes", label: "Observações", type: "textarea", rows: 4 },
  ];

  return (
    <EditDialogButton
      title="Editar Processo"
      description="Atualize os dados do processo jurídico"
      tableName="processes"
      record={process}
      fields={editFields}
      label="Editar"
      size="sm"
      variant="ghost"
    />
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">{label}</Label>{children}</div>;
}
