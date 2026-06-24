import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  Check,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CashFlowChart } from "./CashFlowChart";
import { ExportFinancialReport } from "./ExportFinancialReport";
import { OverdueNotification } from "./OverdueNotification";
import { InterestAndFineCalculator } from "./InterestAndFineCalculator";
import { InstallmentAuditLog } from "./InstallmentAuditLog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatCurrency } from "@/lib/dashboards";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ClientFinancialTabProps {
  clientId: string;
}

export function ClientFinancialTab({ clientId }: ClientFinancialTabProps) {
  const qc = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const { data: contracts = [], isLoading: contractsLoading } = useQuery({
    queryKey: ["contracts", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contracts")
        .select("*")
        .eq("client_id", clientId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: false });

      return error ? [] : (data ?? []);
    },
  });

  const { data: installments = [], isLoading: installmentsLoading } = useQuery({
    queryKey: ["installments", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("installments")
        .select("*")
        .eq("client_id", clientId)
        .order("due_date", { ascending: true });

      return error ? [] : (data ?? []);
    },
  });

  const updateInstallmentStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("installments")
        .update({ status, paid_at: status === "paga" ? new Date().toISOString() : null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Parcela atualizada com sucesso");
      qc.invalidateQueries({ queryKey: ["installments"] });
    },
    onError: () => {
      toast.error("Erro ao atualizar parcela");
    },
  });

  const isLoading = contractsLoading || installmentsLoading;

  // Cálculos
  const totalValue = contracts.reduce((sum, c) => sum + (c.total_value || 0), 0);
  const paidValue = installments
    .filter((i) => i.status === "paga")
    .reduce((sum, i) => sum + (i.amount || 0), 0);
  const pendingValue = installments
    .filter((i) => i.status === "pendente")
    .reduce((sum, i) => sum + (i.amount || 0), 0);
  const overdueValue = installments
    .filter((i) => i.status === "atrasada")
    .reduce((sum, i) => sum + (i.amount || 0), 0);

  // Filtro de parcelas
  const filteredInstallments = installments.filter((i) => {
    if (filterStatus === "all") return true;
    return i.status === filterStatus;
  });

  // Cálculos por contrato
  const contractSummary = contracts.map((c) => {
    const contractInstallments = installments.filter((i) => i.contract_id === c.id);
    const paid = contractInstallments
      .filter((i) => i.status === "paga")
      .reduce((sum, i) => sum + (i.amount || 0), 0);
    const pending = contractInstallments
      .filter((i) => i.status === "pendente")
      .reduce((sum, i) => sum + (i.amount || 0), 0);
    return { contract: c, paid, pending, total: paid + pending };
  });

  if (isLoading) {
    return <div className="text-sm text-muted-foreground">Carregando dados financeiros...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Notificações de Vencimento */}
      <OverdueNotification clientId={clientId} />

      {/* Exportar Relatórios - Botões */}
      <div className="flex justify-end">
        <ExportFinancialReport clientId={clientId} clientName="Cliente" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-600/10 to-blue-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-blue-500" />
              Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {contracts.length} {contracts.length === 1 ? "contrato" : "contratos"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-600/10 to-emerald-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Pago
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(paidValue)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {installments.filter((i) => i.status === "paga").length} parcelas
            </p>
            <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500"
                style={{
                  width: totalValue > 0 ? `${(paidValue / totalValue) * 100}%` : "0%",
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-600/10 to-amber-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-500" />
              Pendente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(pendingValue)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {installments.filter((i) => i.status === "pendente").length} parcelas
            </p>
            <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-yellow-500"
                style={{
                  width: totalValue > 0 ? `${(pendingValue / totalValue) * 100}%` : "0%",
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-600/10 to-rose-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-500" />
              Atrasado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(overdueValue)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {installments.filter((i) => i.status === "atrasada").length} parcelas
            </p>
            {overdueValue > 0 && (
              <div className="mt-2 text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded">
                ⚠️ Requer atenção
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Gerenciar Caixa - Resumo por Contrato */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Gerenciar Caixa</CardTitle>
              <CardDescription>Resumo financeiro por contrato</CardDescription>
            </div>
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          {contractSummary.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">
              Nenhum contrato encontrado
            </div>
          ) : (
            <div className="space-y-3">
              {contractSummary.map(({ contract, paid, pending, total }) => (
                <div key={contract.id} className="glass rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold">{contract.title}</h4>
                      <p className="text-xs text-muted-foreground">
                        {formatCurrency(contract.total_value || 0)} • Status:{" "}
                        <Badge variant="outline" className="ml-1 text-xs">
                          {contract.status}
                        </Badge>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-green-400">
                        {formatCurrency(paid)} pago
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {total > 0 ? Math.round((paid / total) * 100) : 0}% completo
                      </p>
                    </div>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-400"
                      style={{ width: total > 0 ? `${(paid / total) * 100}%` : "0%" }}
                    />
                  </div>
                  {pending > 0 && (
                    <p className="text-xs text-yellow-400 mt-2">
                      Ainda faltam {formatCurrency(pending)} em {installments.filter((i) => i.contract_id === contract.id && i.status === "pendente").length} parcelas
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Parcelas com Filtro e Ações */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Parcelas</CardTitle>
              <CardDescription>
                {filteredInstallments.length}{" "}
                {filteredInstallments.length === 1 ? "parcela" : "parcelas"} encontrada(s)
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="paga">Pagas</SelectItem>
                  <SelectItem value="pendente">Pendentes</SelectItem>
                  <SelectItem value="atrasada">Atrasadas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredInstallments.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">
              Nenhuma parcela encontrada
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parcela</TableHead>
                    <TableHead>Contrato</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInstallments.map((inst) => {
                    const contract = contracts.find((c) => c.id === inst.contract_id);
                    const isOverdue =
                      inst.status === "pendente" &&
                      new Date(inst.due_date) < new Date();

                    return (
                      <TableRow key={inst.id}>
                        <TableCell className="font-medium">#{inst.installment_number}</TableCell>
                        <TableCell className="text-sm">
                          {contract?.title || "N/A"}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(inst.amount || 0)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatDate(inst.due_date)}
                          {isOverdue && (
                            <span className="ml-2 text-xs text-red-500 font-semibold">
                              ⚠️ VENCIDA
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              inst.status === "paga"
                                ? "default"
                                : inst.status === "atrasada"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {inst.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {inst.status !== "paga" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-xs"
                                onClick={() =>
                                  updateInstallmentStatus.mutate({
                                    id: inst.id,
                                    status: "paga",
                                  })
                                }
                                disabled={updateInstallmentStatus.isPending}
                              >
                                <Check className="h-3 w-3 mr-1" />
                                Marcar como Paga
                              </Button>
                            )}
                            {inst.status === "paga" && (
                              <Badge variant="outline" className="text-green-400">
                                ✓ Paga
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Gráfico de Fluxo de Caixa */}
      <CashFlowChart clientId={clientId} />

      {/* Juros e Multa por Atraso */}
      <InterestAndFineCalculator clientId={clientId} />

      {/* Régua de Cobrança */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Régua de Cobrança</CardTitle>
          <CardDescription>Próximas ações baseadas em vencimentos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              {
                label: "D-5 (5 dias antes)",
                value: installments.filter(
                  (i) =>
                    i.status === "pendente" &&
                    new Date(i.due_date) > new Date() &&
                    new Date(i.due_date).getTime() - Date.now() < 5 * 24 * 60 * 60 * 1000
                ).length,
                color: "bg-blue-50 text-blue-700",
                icon: "📅",
              },
              {
                label: "D-0 (No vencimento)",
                value: installments.filter(
                  (i) =>
                    i.status === "pendente" &&
                    new Date(i.due_date).toDateString() === new Date().toDateString()
                ).length,
                color: "bg-yellow-50 text-yellow-700",
                icon: "⏰",
              },
              {
                label: "D+5 (5 dias atrasado)",
                value: installments.filter(
                  (i) =>
                    i.status === "pendente" &&
                    new Date(i.due_date) < new Date() &&
                    new Date(i.due_date).getTime() > Date.now() - 5 * 24 * 60 * 60 * 1000
                ).length,
                color: "bg-orange-50 text-orange-700",
                icon: "⚠️",
              },
              {
                label: "D+30+ (Muito atrasado)",
                value: installments.filter(
                  (i) =>
                    i.status === "pendente" &&
                    new Date(i.due_date).getTime() < Date.now() - 30 * 24 * 60 * 60 * 1000
                ).length,
                color: "bg-red-50 text-red-700",
                icon: "🚨",
              },
            ].map((item) => (
              <div
                key={item.label}
                className={`flex justify-between items-center p-3 rounded-lg ${item.color}`}
              >
                <span className="font-medium">
                  {item.icon} {item.label}
                </span>
                <span className="text-lg font-bold">{item.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Histórico de Mudanças */}
      <InstallmentAuditLog clientId={clientId} />
    </div>
  );
}
