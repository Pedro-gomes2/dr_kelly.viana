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

interface NewContractDialogProps {
  clientId: string;
}

export function NewContractDialog({ clientId }: NewContractDialogProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    total_value: "",
    entry_value: "",
    installments_count: "1",
    success_fee_pct: "",
    status: "ativo",
    signed_at: "",
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!form.title.trim()) {
        toast.error("Título é obrigatório");
        return;
      }
      if (!form.total_value) {
        toast.error("Valor total é obrigatório");
        return;
      }

      const { error } = await supabase.from("contracts").insert({
        title: form.title,
        description: form.description || null,
        total_value: Number(form.total_value),
        entry_value: form.entry_value ? Number(form.entry_value) : 0,
        installments_count: Number(form.installments_count) || 1,
        success_fee_pct: form.success_fee_pct ? Number(form.success_fee_pct) : null,
        status: form.status,
        signed_at: form.signed_at || null,
        client_id: clientId,
        created_by: user?.id,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Contrato criado com sucesso");
      qc.invalidateQueries({ queryKey: ["client-contracts"] });
      setOpen(false);
      setForm({
        title: "",
        description: "",
        total_value: "",
        entry_value: "",
        installments_count: "1",
        success_fee_pct: "",
        status: "ativo",
        signed_at: "",
      });
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao criar contrato");
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="h-4 w-4" /> Novo Contrato
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">
            <span className="neon-text">Novo Contrato</span>
          </DialogTitle>
          <DialogDescription>
            Cadastre um novo contrato para este cliente
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              placeholder="Ex: Contrato de Consultoria Jurídica"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="border-white/10 bg-white/5"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Detalhes do contrato..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="border-white/10 bg-white/5 min-h-20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="total_value">Valor Total *</Label>
              <Input
                id="total_value"
                type="number"
                step="0.01"
                placeholder="Ex: 50000"
                value={form.total_value}
                onChange={(e) => setForm({ ...form, total_value: e.target.value })}
                className="border-white/10 bg-white/5"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="entry_value">Entrada</Label>
              <Input
                id="entry_value"
                type="number"
                step="0.01"
                placeholder="Ex: 5000"
                value={form.entry_value}
                onChange={(e) => setForm({ ...form, entry_value: e.target.value })}
                className="border-white/10 bg-white/5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="installments_count">Nº Parcelas</Label>
              <Input
                id="installments_count"
                type="number"
                min="1"
                value={form.installments_count}
                onChange={(e) => setForm({ ...form, installments_count: e.target.value })}
                className="border-white/10 bg-white/5"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="success_fee_pct">Taxa Sucesso (%)</Label>
              <Input
                id="success_fee_pct"
                type="number"
                step="0.01"
                placeholder="Ex: 30"
                value={form.success_fee_pct}
                onChange={(e) => setForm({ ...form, success_fee_pct: e.target.value })}
                className="border-white/10 bg-white/5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="border-white/10 bg-white/5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="pausado">Pausado</SelectItem>
                  <SelectItem value="finalizado">Finalizado</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="signed_at">Assinado em</Label>
              <Input
                id="signed_at"
                type="date"
                value={form.signed_at}
                onChange={(e) => setForm({ ...form, signed_at: e.target.value })}
                className="border-white/10 bg-white/5"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={() => create.mutate()} disabled={create.isPending} className="gradient-neon text-white neon-glow hover:brightness-110">
            {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Criar Contrato
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
