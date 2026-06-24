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
import { EVENT_TYPE_META } from "@/lib/operational";

interface NewEventDialogProps {
  clientId: string;
}

export function NewEventDialog({ clientId }: NewEventDialogProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "reuniao",
    starts_at: "",
    ends_at: "",
    all_day: false,
    location: "",
    owner_id: "",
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
      if (!form.starts_at) {
        toast.error("Data/hora de início é obrigatória");
        return;
      }
      if (!form.ends_at) {
        toast.error("Data/hora de fim é obrigatória");
        return;
      }
      if (!form.owner_id) {
        toast.error("Selecione quem a agenda será atribuída");
        return;
      }

      const { error } = await supabase.from("events").insert({
        title: form.title,
        description: form.description || null,
        type: form.type,
        starts_at: new Date(form.starts_at).toISOString(),
        ends_at: new Date(form.ends_at).toISOString(),
        all_day: form.all_day,
        location: form.location || null,
        client_id: clientId,
        owner_id: form.owner_id,
        created_by: user?.id,
        status: "agendado",
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Evento criado com sucesso");
      qc.invalidateQueries({ queryKey: ["client-events"] });
      setOpen(false);
      setForm({
        title: "",
        description: "",
        type: "reuniao",
        starts_at: "",
        ends_at: "",
        all_day: false,
        location: "",
        owner_id: "",
      });
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao criar evento");
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="h-4 w-4" /> Novo Evento
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">
            <span className="neon-text">Novo Evento</span>
          </DialogTitle>
          <DialogDescription>
            Agende um novo evento para este cliente
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              placeholder="Ex: Audiência de Julgamento"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="border-white/10 bg-white/5"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Detalhes do evento..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="border-white/10 bg-white/5 min-h-20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="type">Tipo</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger className="border-white/10 bg-white/5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(EVENT_TYPE_META).map(([key, val]) => (
                    <SelectItem key={key} value={key}>
                      {val.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2 flex items-end">
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={form.all_day}
                  onChange={(e) => setForm({ ...form, all_day: e.target.checked })}
                  className="rounded"
                />
                Dia inteiro
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="starts_at">Início *</Label>
              <Input
                id="starts_at"
                type={form.all_day ? "date" : "datetime-local"}
                value={form.starts_at}
                onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                className="border-white/10 bg-white/5"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="ends_at">Fim *</Label>
              <Input
                id="ends_at"
                type={form.all_day ? "date" : "datetime-local"}
                value={form.ends_at}
                onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
                className="border-white/10 bg-white/5"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="location">Local</Label>
            <Input
              id="location"
              placeholder="Ex: TRF1 - Sala 201"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="border-white/10 bg-white/5"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="owner_id">Atribuir à Agenda *</Label>
            <Select value={form.owner_id} onValueChange={(v) => setForm({ ...form, owner_id: v })}>
              <SelectTrigger className="border-white/10 bg-white/5">
                <SelectValue placeholder="Selecione o colaborador" />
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
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={() => create.mutate()} disabled={create.isPending} className="gradient-neon text-white neon-glow hover:brightness-110">
            {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Criar Evento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
