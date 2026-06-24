import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/dashboards";
import { AlertCircle, Calculator } from "lucide-react";

interface InterestAndFineCalculatorProps {
  clientId: string;
}

export function InterestAndFineCalculator({ clientId }: InterestAndFineCalculatorProps) {
  const qc = useQueryClient();
  const [interestRate, setInterestRate] = useState("1"); // 1% ao mês
  const [fineRate, setFineRate] = useState("2"); // 2% de multa

  const { data: overdueInstallments = [] } = useQuery({
    queryKey: ["overdue-for-interest", clientId],
    queryFn: async () => {
      const { data: installments, error } = await supabase
        .from("installments")
        .select("*")
        .eq("client_id", clientId)
        .eq("status", "atrasada");

      if (error) return [];

      return (installments || []).map((inst) => {
        const daysOverdue = Math.floor(
          (Date.now() - new Date(inst.due_date).getTime()) / (1000 * 60 * 60 * 24)
        );
        const originalAmount = inst.amount || 0;
        const fine = originalAmount * (parseFloat(fineRate) / 100);
        const interest =
          originalAmount * (parseFloat(interestRate) / 100) * (daysOverdue / 30);
        const totalAmount = originalAmount + fine + interest;

        return {
          ...inst,
          daysOverdue,
          fine,
          interest,
          totalAmount,
        };
      });
    },
  });

  const applyInterestMutation = useMutation({
    mutationFn: async (installmentId: string) => {
      const inst = overdueInstallments.find((i) => i.id === installmentId);
      if (!inst) throw new Error("Parcela não encontrada");

      const { error } = await supabase
        .from("installments")
        .update({
          interest: inst.interest,
          fine: inst.fine,
          updated_at: new Date().toISOString(),
        })
        .eq("id", installmentId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Juros e multa calculados e aplicados");
      qc.invalidateQueries({ queryKey: ["overdue-for-interest"] });
    },
    onError: () => {
      toast.error("Erro ao aplicar juros e multa");
    },
  });

  const totalOverdueAmount = overdueInstallments.reduce(
    (sum, inst) => sum + inst.originalAmount,
    0
  );
  const totalFine = overdueInstallments.reduce((sum, inst) => sum + inst.fine, 0);
  const totalInterest = overdueInstallments.reduce((sum, inst) => sum + inst.interest, 0);

  if (overdueInstallments.length === 0) {
    return null;
  }

  return (
    <Card className="border-red-500/30 bg-gradient-to-br from-red-600/10 to-orange-600/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Calculator className="h-5 w-5 text-red-500" />
              Juros e Multa por Atraso
            </CardTitle>
            <CardDescription>Parcelas atrasadas com cálculos automáticos</CardDescription>
          </div>
          <AlertCircle className="h-5 w-5 text-red-500" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Configuração de Taxas */}
        <div className="grid grid-cols-2 gap-4 p-3 bg-white/5 rounded-lg">
          <div>
            <Label htmlFor="interest-rate" className="text-xs">
              Taxa de Juros (%/mês)
            </Label>
            <Input
              id="interest-rate"
              type="number"
              step="0.01"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>
          <div>
            <Label htmlFor="fine-rate" className="text-xs">
              Multa (%)
            </Label>
            <Input
              id="fine-rate"
              type="number"
              step="0.01"
              value={fineRate}
              onChange={(e) => setFineRate(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>
        </div>

        {/* Resumo */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="bg-white/5 p-2 rounded">
            <p className="text-muted-foreground">Valor Base</p>
            <p className="font-semibold text-red-400">{formatCurrency(totalOverdueAmount)}</p>
          </div>
          <div className="bg-white/5 p-2 rounded">
            <p className="text-muted-foreground">Multa</p>
            <p className="font-semibold text-orange-400">{formatCurrency(totalFine)}</p>
          </div>
          <div className="bg-white/5 p-2 rounded">
            <p className="text-muted-foreground">Juros</p>
            <p className="font-semibold text-amber-400">{formatCurrency(totalInterest)}</p>
          </div>
        </div>

        {/* Detalhes */}
        <div className="space-y-2">
          {overdueInstallments.map((inst) => (
            <div
              key={inst.id}
              className="flex items-start justify-between p-2 bg-white/5 rounded text-xs"
            >
              <div className="flex-1">
                <p className="font-semibold">
                  Parcela #{inst.installment_number} -{" "}
                  <span className="font-mono">{formatCurrency(inst.originalAmount)}</span>
                </p>
                <p className="text-muted-foreground text-[10px]">
                  Atrasada há {inst.daysOverdue} dias ({formatDate(inst.due_date)})
                </p>
                <div className="mt-1 space-y-0.5 text-[10px]">
                  <p>
                    Multa ({fineRate}%):{" "}
                    <span className="text-orange-400 font-semibold">
                      +{formatCurrency(inst.fine)}
                    </span>
                  </p>
                  <p>
                    Juros ({interestRate}% a.m.):{" "}
                    <span className="text-amber-400 font-semibold">
                      +{formatCurrency(inst.interest)}
                    </span>
                  </p>
                  <p className="pt-1 border-t border-white/10">
                    Total:{" "}
                    <span className="text-red-300 font-bold">
                      {formatCurrency(inst.totalAmount)}
                    </span>
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => applyInterestMutation.mutate(inst.id)}
                disabled={applyInterestMutation.isPending}
                className="h-7 text-xs whitespace-nowrap"
              >
                Aplicar
              </Button>
            </div>
          ))}
        </div>

        <p className="text-[10px] text-muted-foreground">
          💡 Os cálculos são atualizados automaticamente conforme as taxas.
        </p>
      </CardContent>
    </Card>
  );
}
