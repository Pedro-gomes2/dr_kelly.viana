import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, BarChart3, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/dashboards";

interface CaixaManagementPanelProps {
  clientId: string;
}

export function CaixaManagementPanel({ clientId }: CaixaManagementPanelProps) {
  const [period, setPeriod] = useState<"mes" | "trimestre" | "ano">("mes");

  const { data: cashFlow = [] } = useQuery({
    queryKey: ["cash-flow", clientId, period],
    queryFn: async () => {
      const { data: installments, error } = await supabase
        .from("installments")
        .select("*")
        .eq("client_id", clientId)
        .order("paid_at", { ascending: false });

      if (error) return [];

      const now = new Date();
      let startDate = new Date();

      if (period === "mes") {
        startDate.setMonth(now.getMonth() - 1);
      } else if (period === "trimestre") {
        startDate.setMonth(now.getMonth() - 3);
      } else {
        startDate.setFullYear(now.getFullYear() - 1);
      }

      return (installments || []).filter(
        (i) => i.status === "paga" && i.paid_at && new Date(i.paid_at) >= startDate
      );
    },
  });

  const totalIncome = cashFlow.reduce((sum, item) => sum + (item.amount || 0), 0);
  const avgPerPayment = cashFlow.length > 0 ? totalIncome / cashFlow.length : 0;
  const lastPaymentDate = cashFlow.length > 0 ? cashFlow[0].paid_at : null;

  const dailyGroup = cashFlow.reduce(
    (acc, item) => {
      if (!item.paid_at) return acc;
      const date = new Date(item.paid_at).toLocaleDateString("pt-BR");
      if (!acc[date]) acc[date] = 0;
      acc[date] += item.amount || 0;
      return acc;
    },
    {} as Record<string, number>
  );

  const sortedDates = Object.entries(dailyGroup)
    .sort(([dateA], [dateB]) => new Date(dateB).getTime() - new Date(dateA).getTime())
    .slice(0, 10);

  return (
    <div className="space-y-4">
      {/* Period Filter */}
      <div className="flex justify-end">
        <Select value={period} onValueChange={(v: any) => setPeriod(v)}>
          <SelectTrigger className="w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mes">Último Mês</SelectItem>
            <SelectItem value="trimestre">Último Trimestre</SelectItem>
            <SelectItem value="ano">Último Ano</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-green-600/10 to-emerald-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Receita Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalIncome)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {cashFlow.length} {cashFlow.length === 1 ? "pagamento" : "pagamentos"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-600/10 to-cyan-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-500" />
              Média por Pagamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(avgPerPayment)}</div>
            <p className="text-xs text-muted-foreground mt-1">valor médio recebido</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-600/10 to-pink-400/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4 text-purple-500" />
              Último Pagamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-semibold">
              {lastPaymentDate ? formatDate(lastPaymentDate) : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {lastPaymentDate
                ? `há ${Math.floor((Date.now() - new Date(lastPaymentDate).getTime()) / (1000 * 60 * 60 * 24))} dias`
                : "sem pagamentos"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Cash Flow */}
      {sortedDates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Histórico de Pagamentos</CardTitle>
            <CardDescription>Últimos 10 dias com entradas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sortedDates.map(([date, amount]) => (
                <div key={date} className="flex items-center justify-between p-2 rounded bg-white/5">
                  <span className="text-sm">{date}</span>
                  <Badge variant="outline" className="text-green-400">
                    {formatCurrency(amount)}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {cashFlow.length === 0 && (
        <Card>
          <CardContent className="py-8">
            <div className="text-center text-sm text-muted-foreground">
              Nenhum pagamento registrado neste período
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
