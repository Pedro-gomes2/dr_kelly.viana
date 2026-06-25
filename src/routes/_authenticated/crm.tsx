import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core";
import { Plus, Phone, GripVertical } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { FUNNEL_STAGES, PRIORITY_META, type LeadStage } from "@/lib/funnel";

export const Route = createFileRoute("/_authenticated/crm")({
  head: () => ({ meta: [{ title: "Funil Comercial — Escritório Dra. Kelly Viana" }] }),
  component: CrmPage,
});

type Lead = {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_email: string | null;
  case_type: string | null;
  stage: LeadStage;
  priority: "baixa" | "media" | "alta" | "critica";
  origin: string | null;
  estimated_value: number | null;
  notes: string | null;
  client_id: string | null;
  created_at: string;
};

function CrmPage() {
  const qc = useQueryClient();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState<string>("");

  const { data: leads = [] } = useQuery<Lead[]>({
    queryKey: ["leads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Lead[];
    },
  });

  // Filtrar leads por busca e prioridade
  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = !searchQuery ||
      lead.contact_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.contact_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.contact_phone?.includes(searchQuery) ||
      lead.case_type?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPriority = !filterPriority || lead.priority === filterPriority;

    return matchesSearch && matchesPriority;
  });

  const moveStage = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: LeadStage }) => {
      const { error } = await supabase.from("leads").update({ stage }).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, stage }) => {
      await qc.cancelQueries({ queryKey: ["leads"] });
      const prev = qc.getQueryData<Lead[]>(["leads"]);
      qc.setQueryData<Lead[]>(["leads"], (old) =>
        (old ?? []).map((l) => (l.id === id ? { ...l, stage } : l)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["leads"], ctx.prev);
      toast.error("Não foi possível mover o lead");
    },
    onSuccess: () => toast.success("Lead atualizado"),
  });

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over) return;
    const newStage = over.id as LeadStage;
    const lead = leads.find((l) => l.id === active.id);
    if (!lead || lead.stage === newStage) return;
    moveStage.mutate({ id: lead.id, stage: newStage });
  };

  const byStage = (s: LeadStage) => filteredLeads.filter((l) => l.stage === s);

  // Métricas do funil
  const metrics = {
    total: filteredLeads.length,
    value: filteredLeads.reduce((sum, l) => sum + (l.estimated_value || 0), 0),
    byPriority: {
      critica: filteredLeads.filter((l) => l.priority === "critica").length,
      alta: filteredLeads.filter((l) => l.priority === "alta").length,
      media: filteredLeads.filter((l) => l.priority === "media").length,
      baixa: filteredLeads.filter((l) => l.priority === "baixa").length,
    },
  };

  return (
    <AppShell
      title="Funil Comercial"
      subtitle="10 estágios obrigatórios · arraste para mover"
      actions={<NewLeadButton />}
    >
      {/* Filtros e Métricas */}
      <div className="glass mb-6 rounded-2xl p-4 space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Total de Leads</div>
            <div className="text-2xl font-bold mt-1">{metrics.total}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Valor em Pipeline</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(metrics.value)}
            </div>
          </div>
          <div className="col-span-2 grid grid-cols-4 gap-2">
            <div className="text-center">
              <div className="text-xs text-red-400 font-semibold">{metrics.byPriority.critica}</div>
              <div className="text-[10px] text-muted-foreground">Crítica</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-orange-400 font-semibold">{metrics.byPriority.alta}</div>
              <div className="text-[10px] text-muted-foreground">Alta</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-yellow-400 font-semibold">{metrics.byPriority.media}</div>
              <div className="text-[10px] text-muted-foreground">Média</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-blue-400 font-semibold">{metrics.byPriority.baixa}</div>
              <div className="text-[10px] text-muted-foreground">Baixa</div>
            </div>
          </div>
        </div>

        {/* Busca e Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Buscar por nome, email, telefone ou tipo de caso..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white/5 border-white/10"
            />
          </div>
          <Select value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="sm:w-48 bg-white/5 border-white/10">
              <SelectValue placeholder="Filtrar por prioridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Todas as prioridades</SelectItem>
              <SelectItem value="critica">🔴 Crítica</SelectItem>
              <SelectItem value="alta">🟠 Alta</SelectItem>
              <SelectItem value="media">🟡 Média</SelectItem>
              <SelectItem value="baixa">🔵 Baixa</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="scroll-x -mx-2 flex gap-4 overflow-x-auto px-2 pb-4">
          {FUNNEL_STAGES.map((s, idx) => (
            <Column
              key={s.id}
              stage={s.id}
              index={idx}
              label={s.label}
              hint={s.hint}
              leads={byStage(s.id)}
            />
          ))}
        </div>
      </DndContext>
    </AppShell>
  );
}

function Column({
  stage,
  index,
  label,
  hint,
  leads,
}: {
  stage: LeadStage;
  index: number;
  label: string;
  hint: string;
  leads: Lead[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div
      ref={setNodeRef}
      className={`flex w-[290px] shrink-0 flex-col rounded-2xl border transition ${
        isOver ? "border-fuchsia-400/40 bg-fuchsia-500/[0.04]" : "border-white/5 bg-white/[0.02]"
      }`}
    >
      <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
        <span className="text-[10px] tabular-nums text-muted-foreground/60">
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="flex-1">
          <div className="text-sm font-semibold leading-tight">{label}</div>
          <div className="text-[10px] text-muted-foreground">{hint}</div>
        </div>
        <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
          {leads.length}
        </span>
      </div>

      <div className="flex flex-col gap-2 p-2.5">
        {leads.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/5 p-4 text-center text-[11px] text-muted-foreground/60">
            Solte um lead aqui
          </div>
        )}
        {leads.map((l) => (
          <LeadCard key={l.id} lead={l} />
        ))}
      </div>
    </div>
  );
}

function LeadCard({ lead }: { lead: Lead }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead.id,
  });
  const prio = PRIORITY_META[lead.priority];
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      {...attributes}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: isDragging ? 0.5 : 1, y: 0 }}
      className="glass group rounded-xl p-3 transition hover:border-white/15"
    >
      <div className="flex items-start gap-2">
        <button
          {...listeners}
          className="mt-0.5 cursor-grab touch-none text-muted-foreground/40 hover:text-muted-foreground"
          aria-label="Arrastar"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            {lead.client_id ? (
              <Link
                to="/clients/$id"
                params={{ id: lead.client_id }}
                className="truncate text-sm font-medium hover:text-fuchsia-300"
              >
                {lead.contact_name}
              </Link>
            ) : (
              <span className="truncate text-sm font-medium">{lead.contact_name}</span>
            )}
            <span className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${prio.className}`}>
              {prio.label}
            </span>
          </div>
          {lead.case_type && (
            <div className="mt-0.5 text-[11px] text-muted-foreground">{lead.case_type}</div>
          )}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground/80">
            {lead.contact_phone && (
              <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{lead.contact_phone}</span>
            )}
            {lead.estimated_value != null && (
              <span className="inline-flex items-center gap-1 text-emerald-300/80">
                R$ {Number(lead.estimated_value).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function NewLeadButton() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const [form, setForm] = useState({
    contact_name: "",
    contact_phone: "",
    contact_email: "",
    case_type: "",
    priority: "media" as "baixa" | "media" | "alta" | "critica",
    origin: "",
    estimated_value: "",
    notes: "",
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem sessão");
      const { error } = await supabase.from("leads").insert({
        contact_name: form.contact_name,
        contact_phone: form.contact_phone || null,
        contact_email: form.contact_email || null,
        case_type: form.case_type || null,
        priority: form.priority,
        origin: form.origin || null,
        estimated_value: form.estimated_value ? Number(form.estimated_value) : null,
        notes: form.notes || null,
        stage: "novo_lead",
        created_by: u.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Lead criado");
      qc.invalidateQueries({ queryKey: ["leads"] });
      setOpen(false);
      setForm({ contact_name: "", contact_phone: "", contact_email: "", case_type: "", priority: "media", origin: "", estimated_value: "", notes: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="mr-1.5 h-4 w-4" /> Novo Lead
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong border-white/10 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">
            <span className="neon-text">Novo lead</span> no funil
          </DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.contact_name.trim()) return toast.error("Nome é obrigatório");
            create.mutate();
          }}
          className="grid gap-3"
        >
          <Row>
            <Field label="Nome do contato *">
              <Input value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} className="border-white/10 bg-white/5" />
            </Field>
            <Field label="Tipo de caso">
              <Input placeholder="Ex: Aposentadoria" value={form.case_type} onChange={(e) => setForm({ ...form, case_type: e.target.value })} className="border-white/10 bg-white/5" />
            </Field>
          </Row>
          <Row>
            <Field label="Telefone / WhatsApp">
              <Input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} className="border-white/10 bg-white/5" />
            </Field>
            <Field label="E-mail">
              <Input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} className="border-white/10 bg-white/5" />
            </Field>
          </Row>
          <Row>
            <Field label="Origem">
              <Input placeholder="Indicação, Instagram, etc." value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} className="border-white/10 bg-white/5" />
            </Field>
            <Field label="Valor estimado (R$)">
              <Input type="number" step="0.01" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} className="border-white/10 bg-white/5" />
            </Field>
          </Row>
          <Field label="Prioridade">
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as typeof form.priority })}>
              <SelectTrigger className="border-white/10 bg-white/5"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(["baixa","media","alta","critica"] as const).map((p) => (
                  <SelectItem key={p} value={p}>{PRIORITY_META[p].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Observações">
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="min-h-20 border-white/10 bg-white/5" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={create.isPending} className="gradient-neon text-white neon-glow hover:brightness-110">
              {create.isPending ? "Salvando..." : "Criar lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2">{children}</div>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
