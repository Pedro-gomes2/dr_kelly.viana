import { useQuery } from "@tanstack/react-query";
import { X, Edit2, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EditDialogButton, type EditFieldConfig } from "@/components/EditDialog";
import { DeleteButton } from "@/components/delete-button";
import { formatCurrency, formatDate } from "@/lib/dashboards";

interface ContractDetailPanelProps {
  contractId: string;
  onClose: () => void;
}

export function ContractDetailPanel({ contractId, onClose }: ContractDetailPanelProps) {
  const { data: contract, isLoading } = useQuery({
    queryKey: ["contract", contractId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contracts")
        .select("*")
        .eq("id", contractId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: installments = [] } = useQuery({
    queryKey: ["installments", contractId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("installments")
        .select("*")
        .eq("contract_id", contractId)
        .order("due_date", { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  if (isLoading || !contract) {
    return (
      <div className="glass rounded-2xl p-6 h-full flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  const statusColor =
    contract.status === "ativo" ? "default" : contract.status === "cancelado" ? "destructive" : "secondary";

  const paidInstallments = installments.filter((i) => i.status === "paga").length;
  const pendingValue = installments
    .filter((i) => i.status === "pendente")
    .reduce((sum, i) => sum + (i.amount || 0), 0);

  const editFields: EditFieldConfig[] = [
    { name: "title", label: "Título", type: "text", required: true },
    { name: "description", label: "Descrição", type: "textarea", rows: 3 },
    { name: "total_value", label: "Valor Total", type: "number", required: true },
    { name: "entry_value", label: "Entrada", type: "number" },
    { name: "installments_count", label: "Nº de Parcelas", type: "number" },
    { name: "success_fee_pct", label: "Taxa de Sucesso (%)", type: "number" },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: [
        { value: "ativo", label: "Ativo" },
        { value: "pausado", label: "Pausado" },
        { value: "finalizado", label: "Finalizado" },
        { value: "cancelado", label: "Cancelado" },
      ],
    },
    { name: "signed_at", label: "Assinado em", type: "date" },
    { name: "ends_at", label: "Encerra em", type: "date" },
  ];

  return (
    <div className="glass rounded-2xl overflow-hidden flex flex-col max-h-[calc(100vh-300px)]">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600/20 to-emerald-600/20 p-4 border-b border-white/10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg truncate">{contract.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">
              {formatCurrency(contract.total_value || 0)}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <DeleteButton
              table="contracts"
              id={contractId}
              name={contract.title}
              onSuccess={onClose}
              size="sm"
            />
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Conteúdo Scrollável */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Status e Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className={statusColor}>{contract.status}</Badge>
          <div className="text-xs">
            <span className="text-muted-foreground">Parcelas: </span>
            <span className="font-semibold">
              {paidInstallments}/{contract.installments_count}
            </span>
          </div>
        </div>

        {/* Informações Principais */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <span className="text-muted-foreground">Entrada:</span>
              <p className="font-medium">{formatCurrency(contract.entry_value || 0)}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Restante:</span>
              <p className="font-medium text-amber-400">{formatCurrency(pendingValue)}</p>
            </div>
            {contract.success_fee_pct && (
              <div>
                <span className="text-muted-foreground">Taxa de Sucesso:</span>
                <p>{contract.success_fee_pct}%</p>
              </div>
            )}
            {contract.signed_at && (
              <div>
                <span className="text-muted-foreground">Assinado em:</span>
                <p>{formatDate(contract.signed_at)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Parcelas */}
        {installments.length > 0 && (
          <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Parcelas ({installments.length})</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="border rounded overflow-hidden">
                <Table className="text-xs">
                  <TableHeader>
                    <TableRow className="bg-white/5">
                      <TableHead className="py-2 px-3">Nº</TableHead>
                      <TableHead className="py-2 px-3">Valor</TableHead>
                      <TableHead className="py-2 px-3">Vencimento</TableHead>
                      <TableHead className="py-2 px-3">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {installments.slice(0, 5).map((inst) => {
                      const isOverdue =
                        inst.status === "pendente" && new Date(inst.due_date) < new Date();
                      return (
                        <TableRow key={inst.id} className="border-t border-white/5">
                          <TableCell className="py-2 px-3">{inst.installment_number}</TableCell>
                          <TableCell className="py-2 px-3">{formatCurrency(inst.amount || 0)}</TableCell>
                          <TableCell className="py-2 px-3">
                            {formatDate(inst.due_date)}
                            {isOverdue && <span className="ml-1 text-red-400 text-[10px]">VENCIDA</span>}
                          </TableCell>
                          <TableCell className="py-2 px-3">
                            <Badge
                              variant={inst.status === "paga" ? "default" : "secondary"}
                              className="text-[10px]"
                            >
                              {inst.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Descrição */}
        {contract.description && (
          <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Observações</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {contract.description}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-white/10 p-4 space-y-2 bg-white/5">
        <EditDialogButton
          title="Editar Contrato"
          description="Atualize informações do contrato"
          tableName="contracts"
          record={contract}
          fields={editFields}
          label="Editar Detalhes"
          size="sm"
          variant="default"
        />
      </div>
    </div>
  );
}
