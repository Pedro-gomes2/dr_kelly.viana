import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { STAGE_LABEL, PRIORITY_META as LEAD_PRIORITY, type LeadStage, type LeadPriority } from "@/lib/funnel";

interface NewLeadDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  clientId: string;
  triggerLabel?: string;
}

export function NewLeadDialog({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  clientId,
  triggerLabel = "Novo Lead",
}: NewLeadDialogProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [internalOpen, setInternalOpen] = useState(false);

  const open = controlledOpen ?? internalOpen;
  const onOpenChange = controlledOnOpenChange ?? setInternalOpen;

  const [form, setForm] = useState({
    case_type: "",
    stage: "novo" as LeadStage,
    priority: "media" as LeadPriority,
    estimated_value: "",
    notes: "",
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!form.case_type.trim()) {
        toast.error("Tipo de caso é obrigatório");
        return;
      }

      const { error } = await supabase.from("leads").insert({
        case_type: form.case_type,
        stage: form.stage,
        priority: form.priority,
        estimated_value: form.estimated_value ? Number(form.estimated_value) : null,
        notes: form.notes || null,
        client_id: clientId,
        created_by: user?.id,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Lead criado com sucesso");
      qc.invalidateQueries({ queryKey: ["client-leads", clientId] });
      setForm({
        case_type: "",
        stage: "novo",
        priority: "media",
        estimated_value: "",
        notes: "",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao criar lead");
      console.error("Create lead error:", error);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="default" size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Criar Novo Lead</DialogTitle>
          <DialogDescription>Adicione um novo lead para este cliente</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="case_type">Tipo de Caso *</Label>
            <Input
              id="case_type"
              placeholder="Ex: Aposentadoria, Pensão por morte..."
              value={form.case_type}
              onChange={(e) => setForm((p) => ({ ...p, case_type: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="stage">Estágio</Label>
              <Select value={form.stage} onValueChange={(v) => setForm((p) => ({ ...p, stage: v as LeadStage }))}>
                <SelectTrigger id="stage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STAGE_LABEL).map(([val, lbl]) => (
                    <SelectItem key={val} value={val}>
                      {lbl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Prioridade</Label>
              <Select value={form.priority} onValueChange={(v) => setForm((p) => ({ ...p, priority: v as LeadPriority }))}>
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(LEAD_PRIORITY).map(([val, obj]) => (
                    <SelectItem key={val} value={val}>
                      {obj.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="estimated_value">Valor Estimado</Label>
            <Input
              id="estimated_value"
              type="number"
              placeholder="Ex: 50000"
              value={form.estimated_value}
              onChange={(e) => setForm((p) => ({ ...p, estimated_value: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              placeholder="Adicione detalhes sobre este lead..."
              rows={3}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => create.mutate()} disabled={create.isPending} className="gap-2">
            {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
