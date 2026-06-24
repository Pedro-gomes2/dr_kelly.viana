import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Search, User2, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/clients")({
  head: () => ({ meta: [{ title: "Clientes — Escritório Dra. Kelly Viana" }] }),
  component: ClientsPage,
});

type Client = {
  id: string;
  full_name: string;
  cpf: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  created_at: string;
};

function ClientsPage() {
  const [q, setQ] = useState("");
  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["clients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clients")
        .select("id,full_name,cpf,email,phone,city,state,created_at")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const filtered = clients.filter((c) =>
    [c.full_name, c.cpf, c.email, c.phone].join(" ").toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <AppShell title="Clientes" subtitle="Cadastro único · visão 360° por cliente" actions={<NewClientDialog />}>
      <div className="mb-4 flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, CPF, e-mail..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="border-white/10 bg-white/5 pl-9"
          />
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} resultado(s)</span>
      </div>

      <div className="glass overflow-hidden rounded-2xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">CPF</th>
              <th className="px-4 py-3 font-medium">Contato</th>
              <th className="px-4 py-3 font-medium">Localização</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="p-10 text-center text-sm text-muted-foreground">
                  Nenhum cliente encontrado. Cadastre o primeiro.
                </td>
              </tr>
            )}
            {filtered.map((c) => (
              <tr key={c.id} className="group border-b border-white/[0.04] last:border-0 transition hover:bg-white/[0.03]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-8 w-8 place-items-center rounded-full bg-white/5 text-xs">
                      <User2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <div>
                      <div className="font-medium">{c.full_name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        cadastrado em {new Date(c.created_at).toLocaleDateString("pt-BR")}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{c.cpf ?? "—"}</td>
                <td className="px-4 py-3">
                  <div className="leading-tight">
                    {c.email && <div className="text-xs">{c.email}</div>}
                    {c.phone && <div className="text-[11px] text-muted-foreground">{c.phone}</div>}
                    {!c.email && !c.phone && <span className="text-muted-foreground">—</span>}
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {[c.city, c.state].filter(Boolean).join(" / ") || "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to="/clients/$id"
                    params={{ id: c.id }}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition group-hover:text-fuchsia-300"
                  >
                    Abrir 360° <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}

function NewClientDialog() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const [form, setForm] = useState({
    full_name: "", cpf: "", rg: "", email: "", phone: "", whatsapp: "",
    address: "", city: "", state: "", zip_code: "", notes: "",
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem sessão");
      const { error } = await supabase.from("clients").insert({
        ...form,
        cpf: form.cpf || null, rg: form.rg || null, email: form.email || null,
        phone: form.phone || null, whatsapp: form.whatsapp || null, address: form.address || null,
        city: form.city || null, state: form.state || null, zip_code: form.zip_code || null,
        notes: form.notes || null,
        created_by: u.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cliente cadastrado");
      qc.invalidateQueries({ queryKey: ["clients"] });
      setOpen(false);
      setForm({ full_name: "", cpf: "", rg: "", email: "", phone: "", whatsapp: "", address: "", city: "", state: "", zip_code: "", notes: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="mr-1.5 h-4 w-4" /> Novo Cliente
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong border-white/10 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display"><span className="neon-text">Novo cliente</span></DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); if (!form.full_name.trim()) return toast.error("Nome é obrigatório"); create.mutate(); }} className="grid gap-3">
          <Field label="Nome completo *">
            <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="border-white/10 bg-white/5" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="CPF"><Input value={form.cpf} onChange={(e) => setForm({ ...form, cpf: e.target.value })} className="border-white/10 bg-white/5" /></Field>
            <Field label="RG"><Input value={form.rg} onChange={(e) => setForm({ ...form, rg: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="E-mail"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border-white/10 bg-white/5" /></Field>
            <Field label="Telefone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
          <Field label="WhatsApp"><Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          <Field label="Endereço"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Cidade"><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="border-white/10 bg-white/5" /></Field>
            <Field label="UF"><Input maxLength={2} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })} className="border-white/10 bg-white/5" /></Field>
            <Field label="CEP"><Input value={form.zip_code} onChange={(e) => setForm({ ...form, zip_code: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">{label}</Label>{children}</div>;
}
