import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { PRIORITY_META, type TaskPriority, type TaskStatus } from "@/lib/operational";

interface NewTaskDialogProps {
  clientId: string;
  processId?: string;
}

export function NewTaskDialog({ clientId, processId }: NewTaskDialogProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "media" as TaskPriority,
    due_at: "",
    assigned_to: "",
    sla_hours: "",
  });

  const { data: collaborators = [] } = useQuery({
    queryKey: ["collaborators"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name")
        .order("full_name");
      if (error) throw error;
      return data || [];
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!form.title.trim()) {
        toast.error("Título é obrigatório");
        return;
      }
      if (!form.assigned_to) {
        toast.error("Selecione um responsável");
        return;
      }

      const { error } = await supabase.from("tasks").insert({
        title: form.title,
        description: form.description || null,
        priority: form.priority,
        due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
        sla_hours: form.sla_hours ? Number(form.sla_hours) : null,
        client_id: clientId,
        process_id: processId || null,
        assigned_to: form.assigned_to,
        created_by: user?.id,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Tarefa criada com sucesso");
      qc.invalidateQueries({ queryKey: ["client-tasks"] });
      setOpen(false);
      setForm({
        title: "",
        description: "",
        priority: "media",
        due_at: "",
        assigned_to: "",
        sla_hours: "",
      });
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao criar tarefa");
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="h-4 w-4" /> Nova Tarefa
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">
            <span className="neon-text">Nova Tarefa</span>
          </DialogTitle>
          <DialogDescription>
            Crie uma nova tarefa para este cliente
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              placeholder="Ex: Solicitar documentação"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="border-white/10 bg-white/5"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Detalhes da tarefa..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="border-white/10 bg-white/5 min-h-20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="priority">Prioridade</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as TaskPriority })}>
                <SelectTrigger className="border-white/10 bg-white/5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PRIORITY_META).map(([key, val]) => (
                    <SelectItem key={key} value={key}>
                      {val.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="due_at">Prazo</Label>
              <Input
                id="due_at"
                type="datetime-local"
                value={form.due_at}
                onChange={(e) => setForm({ ...form, due_at: e.target.value })}
                className="border-white/10 bg-white/5"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="assigned_to">Responsável *</Label>
            <Select value={form.assigned_to} onValueChange={(v) => setForm({ ...form, assigned_to: v })}>
              <SelectTrigger className="border-white/10 bg-white/5">
                <SelectValue placeholder="Selecione o responsável" />
              </SelectTrigger>
              <SelectContent>
                {collaborators.map((col) => (
                  <SelectItem key={col.id} value={col.id}>
                    {col.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="sla_hours">SLA (horas)</Label>
            <Input
              id="sla_hours"
              type="number"
              placeholder="Ex: 24"
              value={form.sla_hours}
              onChange={(e) => setForm({ ...form, sla_hours: e.target.value })}
              className="border-white/10 bg-white/5"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={() => create.mutate()} disabled={create.isPending} className="gradient-neon text-white neon-glow hover:brightness-110">
            {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Criar Tarefa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
