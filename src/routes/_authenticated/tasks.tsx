import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  DndContext, DragOverlay, PointerSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { AlarmClock, AlertTriangle, Calendar, Plus, User2 } from "lucide-react";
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
import {
  PRIORITY_META, TASK_STATUS_META, slaState, type TaskPriority, type TaskStatus,
} from "@/lib/operational";
import { EditDialogButton, type EditFieldConfig } from "@/components/EditDialog";

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({ meta: [{ title: "Tarefas & SLA — Escritório Dra. Kelly Viana" }] }),
  component: TasksPage,
});

const COLS: TaskStatus[] = ["todo", "doing", "blocked", "done"];

type Task = {
  id: string; title: string; description: string | null;
  status: TaskStatus; priority: TaskPriority;
  due_at: string | null; sla_hours: number | null;
  client_id: string | null; process_id: string | null;
  assigned_to: string | null; completed_at: string | null;
  created_at: string;
};

function TasksPage() {
  const qc = useQueryClient();
  const [active, setActive] = useState<Task | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["tasks"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks").select("*").eq("is_deleted", false)
        .order("due_at", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as Task[];
    },
  });

  const byCol = useMemo(() => {
    const m: Record<TaskStatus, Task[]> = { todo: [], doing: [], blocked: [], done: [] };
    for (const t of tasks) m[t.status].push(t);
    return m;
  }, [tasks]);

  const breaches = tasks.filter((t) => {
    const s = slaState(t.due_at, t.status);
    return s?.breached;
  }).length;

  const move = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TaskStatus }) => {
      const patch: Partial<Task> & { completed_at?: string | null } = { status };
      if (status === "done") patch.completed_at = new Date().toISOString();
      else patch.completed_at = null;
      const { error } = await supabase.from("tasks").update(patch).eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const prev = qc.getQueryData<Task[]>(["tasks"]);
      qc.setQueryData<Task[]>(["tasks"], (old) => (old ?? []).map((t) => (t.id === id ? { ...t, status } : t)));
      return { prev };
    },
    onError: (_e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(["tasks"], ctx.prev); toast.error("Falha ao mover"); },
    onSettled: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  function onStart(e: DragStartEvent) {
    setActive(tasks.find((t) => t.id === e.active.id) ?? null);
  }
  function onEnd(e: DragEndEvent) {
    setActive(null);
    const overId = e.over?.id as TaskStatus | undefined;
    const id = e.active.id as string;
    if (!overId || !COLS.includes(overId)) return;
    const task = tasks.find((t) => t.id === id);
    if (!task || task.status === overId) return;
    move.mutate({ id, status: overId });
  }

  return (
    <AppShell
      title="Tarefas & SLA"
      subtitle="Kanban operacional com motor de prazo"
      actions={<NewTaskDialog />}
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <Metric label="A fazer" value={byCol.todo.length} />
        <Metric label="Em curso" value={byCol.doing.length} tone="text-indigo-200" />
        <Metric label="Bloqueadas" value={byCol.blocked.length} tone="text-amber-200" />
        <Metric label="SLA estourado" value={breaches} tone={breaches ? "text-red-300 neon-text" : "text-emerald-200"} icon={<AlertTriangle className="h-4 w-4" />} />
      </div>

      <DndContext sensors={sensors} onDragStart={onStart} onDragEnd={onEnd}>
        <div className="grid gap-4 lg:grid-cols-4">
          {COLS.map((s) => (
            <Column key={s} status={s} tasks={byCol[s]} />
          ))}
        </div>
        <DragOverlay>{active ? <TaskCard task={active} dragging /> : null}</DragOverlay>
      </DndContext>
    </AppShell>
  );
}

function Metric({ label, value, tone = "text-foreground", icon }: { label: string; value: number; tone?: string; icon?: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>{label}</span>{icon}
      </div>
      <div className={`mt-1 font-display text-2xl font-semibold ${tone}`}>{value}</div>
    </div>
  );
}

function Column({ status, tasks }: { status: TaskStatus; tasks: Task[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = TASK_STATUS_META[status];
  return (
    <div ref={setNodeRef} className={`glass flex min-h-[60vh] flex-col rounded-2xl p-3 transition ${isOver ? "ring-2 ring-fuchsia-400/40" : ""}`}>
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="text-xs font-medium">{meta.label}</div>
        <span className={`rounded px-1.5 py-0.5 text-[10px] ${meta.tone}`}>{tasks.length}</span>
      </div>
      <div className="space-y-2">
        {tasks.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/5 p-4 text-center text-[11px] text-muted-foreground">vazio</div>
        )}
        {tasks.map((t) => <DraggableTask key={t.id} task={t} />)}
      </div>
    </div>
  );
}

function DraggableTask({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} className={`cursor-grab touch-none ${isDragging ? "opacity-30" : ""}`}>
      <TaskCard task={task} />
    </div>
  );
}

function TaskCard({ task, dragging }: { task: Task; dragging?: boolean }) {
  const p = PRIORITY_META[task.priority];
  const sla = slaState(task.due_at, task.status);
  return (
    <motion.div
      layout
      className={`glass-strong rounded-xl border border-white/5 p-3 ${dragging ? "shadow-2xl ring-1 ring-fuchsia-400/40" : ""} ${sla?.breached ? "border-red-400/40" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-snug flex-1">{task.title}</p>
        <div className="shrink-0 flex items-center gap-1">
          <span className={`rounded px-1.5 py-0.5 text-[9px] uppercase ${p.tone}`}>{p.label}</span>
          {!dragging && <TaskEditButton task={task} />}
        </div>
      </div>
      {task.description && <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{task.description}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
        {task.due_at && (
          <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(task.due_at).toLocaleDateString("pt-BR")}</span>
        )}
        {sla && (
          <span className={`inline-flex items-center gap-1 ${sla.breached ? "text-red-300" : "text-amber-200"}`}>
            <AlarmClock className="h-3 w-3" />{sla.label}
          </span>
        )}
      </div>
    </motion.div>
  );
}

function TaskEditButton({ task }: { task: Task }) {
  const editFields: EditFieldConfig[] = [
    { name: "title", label: "Título", type: "text", required: true },
    { name: "description", label: "Descrição", type: "textarea", rows: 3 },
    {
      name: "priority",
      label: "Prioridade",
      type: "select",
      options: (Object.keys(PRIORITY_META) as TaskPriority[]).map((k) => ({
        value: k,
        label: PRIORITY_META[k].label,
      })),
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: (Object.keys(TASK_STATUS_META) as TaskStatus[]).map((k) => ({
        value: k,
        label: TASK_STATUS_META[k].label,
      })),
    },
    { name: "due_at", label: "Prazo", type: "date" },
    { name: "sla_hours", label: "SLA (horas)", type: "number" },
  ];

  return (
    <EditDialogButton
      title="Editar Tarefa"
      description="Atualize o título, prioridade, prazo e status"
      tableName="tasks"
      record={task}
      fields={editFields}
      label="Editar"
      size="sm"
      variant="ghost"
    />
  );
}

function NewTaskDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "", description: "", priority: "media" as TaskPriority,
    due_at: "", sla_hours: "",
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem sessão");
      const { error } = await supabase.from("tasks").insert({
        title: form.title,
        description: form.description || null,
        priority: form.priority,
        due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
        sla_hours: form.sla_hours ? Number(form.sla_hours) : null,
        created_by: u.user.id,
        assigned_to: u.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Tarefa criada");
      qc.invalidateQueries({ queryKey: ["tasks"] });
      setOpen(false);
      setForm({ title: "", description: "", priority: "media", due_at: "", sla_hours: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="mr-1.5 h-4 w-4" /> Nova tarefa
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong border-white/10 sm:max-w-lg">
        <DialogHeader><DialogTitle className="font-display"><span className="neon-text">Nova tarefa</span></DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); if (!form.title.trim()) return toast.error("Título obrigatório"); create.mutate(); }} className="grid gap-3">
          <Field label="Título *"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          <Field label="Descrição"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="border-white/10 bg-white/5 min-h-20" /></Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Prioridade">
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as TaskPriority })}>
                <SelectTrigger className="border-white/10 bg-white/5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(PRIORITY_META) as TaskPriority[]).map((k) => (
                    <SelectItem key={k} value={k}>{PRIORITY_META[k].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Prazo">
              <Input type="datetime-local" value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })} className="border-white/10 bg-white/5" />
            </Field>
            <Field label="SLA (horas)">
              <Input type="number" min={1} value={form.sla_hours} onChange={(e) => setForm({ ...form, sla_hours: e.target.value })} className="border-white/10 bg-white/5" />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={create.isPending} className="gradient-neon text-white neon-glow hover:brightness-110">
              {create.isPending ? "Salvando..." : "Criar"}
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

// avoid unused import warning
void User2;
