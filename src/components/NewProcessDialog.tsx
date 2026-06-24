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
import { PROCESS_STATUS_META, type ProcessStatus } from "@/lib/operational";

interface NewProcessDialogProps {
  clientId: string;
}

export function NewProcessDialog({ clientId }: NewProcessDialogProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    cnj_number: "",
    internal_number: "",
    court: "",
    jurisdiction: "",
    area: "",
    adverse_party: "",
    case_value: "",
    status: "ativo" as ProcessStatus,
    next_deadline: "",
    responsible_id: "",
    notes: "",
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
      if (!form.court && !form.cnj_number && !form.internal_number) {
        toast.error("Preencha pelo menos tribunal ou número do processo");
        return;
      }
      if (!form.responsible_id) {
        toast.error("Selecione um responsável");
        return;
      }

      const { error } = await supabase.from("processes").insert({
        cnj_number: form.cnj_number || null,
        internal_number: form.internal_number || null,
        court: form.court || null,
        jurisdiction: form.jurisdiction || null,
        area: form.area || null,
        adverse_party: form.adverse_party || null,
        case_value: form.case_value ? Number(form.case_value) : null,
        status: form.status,
        next_deadline: form.next_deadline ? new Date(form.next_deadline).toISOString() : null,
        client_id: clientId,
        responsible_id: form.responsible_id,
        created_by: user?.id,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Processo criado com sucesso");
      qc.invalidateQueries({ queryKey: ["client-processes"] });
      setOpen(false);
      setForm({
        cnj_number: "",
        internal_number: "",
        court: "",
        jurisdiction: "",
        area: "",
        adverse_party: "",
        case_value: "",
        status: "ativo",
        next_deadline: "",
        responsible_id: "",
        notes: "",
      });
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao criar processo");
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="h-4 w-4" /> Novo Processo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">
            <span className="neon-text">Novo Processo</span>
          </DialogTitle>
          <DialogDescription>
            Cadastre um novo processo jurídico para este cliente
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 py-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="cnj_number">Nº CNJ</Label>
              <Input
                id="cnj_number"
                placeholder="Ex: 0123456-12.2026.8.01.0001"
                value={form.cnj_number}
                onChange={(e) => setForm({ ...form, cnj_number: e.target.value })}
                className="border-white/10 bg-white/5 text-xs"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="internal_number">Nº Interno</Label>
              <Input
                id="internal_number"
                placeholder="Ex: 2026-001"
                value={form.internal_number}
                onChange={(e) => setForm({ ...form, internal_number: e.target.value })}
                className="border-white/10 bg-white/5 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="court">Tribunal / Vara *</Label>
            <Input
              id="court"
              placeholder="Ex: TRF1 - 5ª Vara Previdenciária"
              value={form.court}
              onChange={(e) => setForm({ ...form, court: e.target.value })}
              className="border-white/10 bg-white/5"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="area">Área</Label>
              <Input
                id="area"
                placeholder="Ex: Previdenciário"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="border-white/10 bg-white/5 text-xs"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="jurisdiction">Comarca</Label>
              <Input
                id="jurisdiction"
                placeholder="Ex: São Paulo"
                value={form.jurisdiction}
                onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
                className="border-white/10 bg-white/5 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="adverse_party">Parte Adversa</Label>
            <Input
              id="adverse_party"
              placeholder="Ex: INSS"
              value={form.adverse_party}
              onChange={(e) => setForm({ ...form, adverse_party: e.target.value })}
              className="border-white/10 bg-white/5"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="case_value">Valor da Causa</Label>
              <Input
                id="case_value"
                type="number"
                step="0.01"
                placeholder="Ex: 50000"
                value={form.case_value}
                onChange={(e) => setForm({ ...form, case_value: e.target.value })}
                className="border-white/10 bg-white/5 text-xs"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as ProcessStatus })}>
                <SelectTrigger className="border-white/10 bg-white/5 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PROCESS_STATUS_META).map(([key, val]) => (
                    <SelectItem key={key} value={key}>
                      {val.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="next_deadline">Próximo Prazo</Label>
            <Input
              id="next_deadline"
              type="datetime-local"
              value={form.next_deadline}
              onChange={(e) => setForm({ ...form, next_deadline: e.target.value })}
              className="border-white/10 bg-white/5"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="responsible_id">Responsável *</Label>
            <Select value={form.responsible_id} onValueChange={(v) => setForm({ ...form, responsible_id: v })}>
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
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              placeholder="Anotações sobre o processo..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="border-white/10 bg-white/5 min-h-20"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={() => create.mutate()} disabled={create.isPending} className="gradient-neon text-white neon-glow hover:brightness-110">
            {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Criar Processo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
