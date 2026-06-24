import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { formatCurrency } from "@/lib/dashboards";

interface CashFlowChartProps {
  clientId: string;
}

export function CashFlowChart({ clientId }: CashFlowChartProps) {
  const { data: chartData = [] } = useQuery({
    queryKey: ["cash-flow-chart", clientId],
    queryFn: async () => {
      const { data: installments, error } = await supabase
        .from("installments")
        .select("*")
        .eq("client_id", clientId)
        .order("due_date", { ascending: true });

      if (error) return [];

      // Agrupar por mês
      const monthlyData: Record<string, { pendente: number; paga: number; atrasada: number }> = {};

      (installments || []).forEach((inst) => {
        const date = new Date(inst.due_date);
        const monthKey = `${date.getMonth() + 1}/${date.getFullYear()}`;

        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { pendente: 0, paga: 0, atrasada: 0 };
        }

        const amount = inst.amount || 0;
        if (inst.status === "paga") {
          monthlyData[monthKey].paga += amount;
        } else if (inst.status === "atrasada") {
          monthlyData[monthKey].atrasada += amount;
        } else {
          monthlyData[monthKey].pendente += amount;
        }
      });

      // Converter para array e ordenar
      return Object.entries(monthlyData).map(([month, values]) => ({
        mes: month,
        ...values,
      }));
    },
  });

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Fluxo de Caixa por Mês</CardTitle>
          <CardDescription>Visualize tendências de pagamento</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            Sem dados para exibir
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fluxo de Caixa por Mês</CardTitle>
        <CardDescription>Pagos vs. Pendentes vs. Atrasados</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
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
            <Bar dataKey="paga" stackId="a" fill="#10b981" name="Pago" />
            <Bar dataKey="pendente" stackId="a" fill="#f59e0b" name="Pendente" />
            <Bar dataKey="atrasada" stackId="a" fill="#ef4444" name="Atrasado" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
