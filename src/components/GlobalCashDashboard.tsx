import { useQuery } from "@tanstack/react-query";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency, formatDate } from "@/lib/dashboards";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export function GlobalCashDashboard() {
  const { data: globalStats = {}, isLoading: statsLoading } = useQuery({
    queryKey: ["global-cash-stats"],
    queryFn: async () => {
      const { data: installments, error } = await supabase
        .from("installments")
        .select("*, contracts(title, client_id), clients(full_name)");

      if (error) return {};

      const paidValue = (installments || [])
        .filter((i) => i.status === "paga")
        .reduce((sum, i) => sum + (i.amount || 0), 0);
      const pendingValue = (installments || [])
        .filter((i) => i.status === "pendente")
        .reduce((sum, i) => sum + (i.amount || 0), 0);
      const overdueValue = (installments || [])
        .filter((i) => i.status === "atrasada")
        .reduce((sum, i) => sum + (i.amount || 0), 0);

      return {
        totalInstallments: installments?.length || 0,
        paidValue,
        pendingValue,
        overdueValue,
        totalValue: paidValue + pendingValue + overdueValue,
      };
    },
  });

  const { data: clientCashFlow = [] } = useQuery({
    queryKey: ["client-cash-flow"],
    queryFn: async () => {
      const { data: clients, error: clientError } = await supabase
        .from("clients")
        .select("id, full_name");

      if (clientError) return [];

      const clientFlow = await Promise.all(
        (clients || []).map(async (client) => {
          const { data: installments } = await supabase
            .from("installments")
            .select("*")
            .eq("client_id", client.id);

          const paid = (installments || [])
            .filter((i) => i.status === "paga")
            .reduce((sum, i) => sum + (i.amount || 0), 0);
          const pending = (installments || [])
            .filter((i) => i.status === "pendente")
            .reduce((sum, i) => sum + (i.amount || 0), 0);
          const overdue = (installments || [])
            .filter((i) => i.status === "atrasada")
            .reduce((sum, i) => sum + (i.amount || 0), 0);

          return {
            clientId: client.id,
            clientName: client.full_name,
            paid,
            pending,
            overdue,
            total: paid + pending + overdue,
            completionRate: total > 0 ? Math.round((paid / total) * 100) : 0,
          };
        })
      );

      return clientFlow.filter((c) => c.total > 0).sort((a, b) => b.total - a.total);
    },
  });

  const { data: monthlyTrend = [] } = useQuery({
    queryKey: ["monthly-cash-trend"],
    queryFn: async () => {
      const { data: installments } = await supabase
        .from("installments")
        .select("*")
        .order("paid_at", { ascending: true });

      const monthlyData: Record<string, { incoming: number; pending: number }> = {};

      (installments || []).forEach((inst) => {
        if (inst.status !== "paga" && !inst.paid_at) return;

        const date = inst.paid_at ? new Date(inst.paid_at) : new Date(inst.due_date);
        const monthKey = `${(date.getMonth() + 1).toString().padStart(2, "0")}/${date.getFullYear()}`;

        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { incoming: 0, pending: 0 };
        }

        if (inst.status === "paga" && inst.paid_at) {
          monthlyData[monthKey].incoming += inst.amount || 0;
        } else {
          monthlyData[monthKey].pending += inst.amount || 0;
        }
      });

      return Object.entries(monthlyData)
        .map(([month, values]) => ({
          mes: month,
          ...values,
        }))
        .slice(-12);
    },
  });

  if (statsLoading) {
    return <div className="text-muted-foreground">Carregando dados de caixa global...</div>;
  }

  return (
    <div className="space-y-6">
      {/* KPI Global */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-600/10 to-blue-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-blue-500" />
              Valor Total em Contratos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(globalStats.totalValue || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {globalStats.totalInstallments} parcelas
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-600/10 to-emerald-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Total Recebido
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(globalStats.paidValue || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {globalStats.totalValue > 0
                ? Math.round(((globalStats.paidValue || 0) / globalStats.totalValue) * 100)
                : 0}
              % recebido
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-600/10 to-amber-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-500" />
              A Receber
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(globalStats.pendingValue || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">em aberto</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-600/10 to-rose-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-red-500" />
              Atrasado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(globalStats.overdueValue || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">crítico</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Tendência */}
      {monthlyTrend.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Tendência de Caixa - Últimos 12 Meses</CardTitle>
            <CardDescription>Receitas vs. Pendências</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="mes" stroke="rgba(255,255,255,0.5)" />
                <YAxis stroke="rgba(255,255,255,0.5)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(0,0,0,0.8)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "8px",
                  }}
                  formatter={(value: any) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="incoming" fill="#10b981" name="Receitas" />
                <Bar dataKey="pending" fill="#f59e0b" name="Pendências" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Clientes com Maior Fluxo */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5" />
                Top Clientes por Valor em Contratos
              </CardTitle>
              <CardDescription>Clientes com maior volume financeiro</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {clientCashFlow.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">
              Nenhum dado de fluxo de caixa
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-right">Total Contratado</TableHead>
                  <TableHead className="text-right">Recebido</TableHead>
                  <TableHead className="text-right">Pendente</TableHead>
                  <TableHead className="text-right">Atrasado</TableHead>
                  <TableHead className="text-right">Progresso</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientCashFlow.slice(0, 10).map((client) => (
                  <TableRow key={client.clientId}>
                    <TableCell className="font-medium">{client.clientName}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(client.total)}
                    </TableCell>
                    <TableCell className="text-right text-green-400">
                      {formatCurrency(client.paid)}
                    </TableCell>
                    <TableCell className="text-right text-yellow-400">
                      {formatCurrency(client.pending)}
                    </TableCell>
                    <TableCell className="text-right text-red-400">
                      {formatCurrency(client.overdue)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline">{client.completionRate}%</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
