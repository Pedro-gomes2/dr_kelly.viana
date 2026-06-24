import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Upload,
  Download,
  Trash2,
  Filter,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { supabase } from "@/integrations/supabase/client";
import { DOC_CATEGORY_META, type DocCategory } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/documentos")({
  head: () => ({ meta: [{ title: "GED — Dra. Kelly Viana" }] }),
  component: DocumentosPage,
});

function humanSize(n: number | null | undefined) {
  if (!n) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let v = n;
  let i = 0;
  while (v > 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(1)} ${units[i]}`;
}

function DocumentosPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<DocCategory | "all">("all");
  const [search, setSearch] = useState("");

  const { data: docs = [] } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documents")
        .select("*, clients(full_name)")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });

  const filtered = docs.filter((d: any) => {
    if (filter !== "all" && d.category !== filter) return false;
    if (search && !`${d.title} ${d.clients?.full_name ?? ""} ${(d.tags ?? []).join(" ")}`.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  const download = async (d: any) => {
    const { data, error } = await supabase.storage.from("documents").createSignedUrl(d.storage_path, 60 * 5);
    if (error) return toast.error(error.message);
    window.open(data.signedUrl, "_blank");
  };

  const remove = useMutation({
    mutationFn: async (d: any) => {
      await supabase.storage.from("documents").remove([d.storage_path]);
      const { error } = await supabase.from("documents").update({ is_deleted: true }).eq("id", d.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Documento removido");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const totalSize = filtered.reduce((acc: number, d: any) => acc + (d.size_bytes ?? 0), 0);

  return (
    <AppShell
      title="Documentos (GED)"
      subtitle="Repositório central — vincule a clientes e processos"
      actions={<UploadButton />}
    >
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 grid gap-3 md:grid-cols-4"
      >
        <div className="glass rounded-2xl p-4">
          <div className="text-[11px] text-muted-foreground">Total no acervo</div>
          <div className="mt-1 font-display text-2xl font-semibold">{docs.length}</div>
        </div>
        <div className="glass rounded-2xl p-4">
          <div className="text-[11px] text-muted-foreground">Resultado filtrado</div>
          <div className="mt-1 font-display text-2xl font-semibold">{filtered.length}</div>
        </div>
        <div className="glass rounded-2xl p-4">
          <div className="text-[11px] text-muted-foreground">Volume filtrado</div>
          <div className="mt-1 font-display text-2xl font-semibold">{humanSize(totalSize)}</div>
        </div>
        <div className="glass rounded-2xl p-4">
          <div className="text-[11px] text-muted-foreground">Categorias</div>
          <div className="mt-1 font-display text-2xl font-semibold">{Object.keys(DOC_CATEGORY_META).length}</div>
        </div>
      </motion.div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Filter className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por título, cliente, tag…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-72 pl-7"
          />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as categorias</SelectItem>
            {Object.entries(DOC_CATEGORY_META).map(([k, m]) => (
              <SelectItem key={k} value={k}>{m.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="glass overflow-hidden rounded-2xl">
        <table className="w-full text-sm">
          <thead className="border-b border-white/5 bg-white/5 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Documento</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Tamanho</th>
              <th className="px-4 py-3">Enviado em</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-xs text-muted-foreground">
                  <FolderOpen className="mx-auto mb-2 h-6 w-6 opacity-50" />
                  Nenhum documento encontrado.
                </td>
              </tr>
            )}
            {filtered.map((d: any) => {
              const meta = DOC_CATEGORY_META[d.category as DocCategory];
              return (
                <tr key={d.id} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{d.title}</div>
                        {d.description && <div className="text-[11px] text-muted-foreground">{d.description}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-md px-2 py-0.5 text-[10px] ${meta.tone}`}>{meta.label}</span>
                  </td>
                  <td className="px-4 py-3">
                    {d.client_id ? (
                      <Link to="/clients/$id" params={{ id: d.client_id }} className="hover:underline">
                        {d.clients?.full_name ?? "—"}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">{humanSize(d.size_bytes)}</td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">
                    {new Date(d.created_at).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" className="h-7 text-[11px]" onClick={() => download(d)}>
                      <Download className="mr-1 h-3 w-3" /> Abrir
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-[11px] text-red-300 hover:text-red-200"
                      onClick={() => {
                        if (confirm("Remover este documento?")) remove.mutate(d);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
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

function UploadButton() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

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
    title: "",
    category: "outro" as DocCategory,
    client_id: "",
    description: "",
    tags: "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return toast.error("Selecione um arquivo");
    if (!form.title.trim()) return toast.error("Informe um título");
    setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const path = `${u.user?.id ?? "anon"}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
      const { error: upErr } = await supabase.storage.from("documents").upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from("documents").insert({
        title: form.title,
        category: form.category,
        client_id: form.client_id || null,
        description: form.description || null,
        tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        storage_path: path,
        mime_type: file.type,
        size_bytes: file.size,
        uploaded_by: u.user?.id ?? null,
      });
      if (insErr) throw insErr;
      toast.success("Documento enviado");
      qc.invalidateQueries({ queryKey: ["documents"] });
      setOpen(false);
      setForm({ title: "", category: "outro", client_id: "", description: "", tags: "" });
    } catch (e: any) {
      toast.error(e.message ?? "Erro no envio");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gradient-neon"><Upload className="mr-1 h-3 w-3" /> Enviar documento</Button>
      </DialogTrigger>
      <DialogContent className="glass-strong max-w-lg">
        <DialogHeader><DialogTitle>Enviar para o GED</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-2">
            <Label>Arquivo</Label>
            <Input ref={fileRef} type="file" />
          </div>
          <div className="grid gap-2">
            <Label>Título</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Categoria</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as DocCategory })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(DOC_CATEGORY_META).map(([k, m]) => (
                    <SelectItem key={k} value={k}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Cliente (opcional)</Label>
              <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Tags (separadas por vírgula)</Label>
            <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="ex.: urgente, trabalhista" />
          </div>
          <div className="grid gap-2">
            <Label>Descrição</Label>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <Button onClick={submit} disabled={busy} className="gradient-neon">
            {busy ? "Enviando…" : "Enviar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
