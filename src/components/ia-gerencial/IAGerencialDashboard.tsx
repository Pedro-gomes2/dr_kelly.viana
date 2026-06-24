import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { AIInsightsService } from "@/lib/services/ai-insights.service";
import type { IA3PillarReport } from "@/lib/ai-insights-types";
import { ProductivityPillar } from "./pillar1/ProductivityPillar";
import { FinancialPillar } from "./pillar2/FinancialPillar";
import { LeadPillar } from "./pillar3/LeadPillar";
import { toast } from "sonner";

export function IAGerencialDashboard() {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: report, isLoading, refetch } = useQuery({
    queryKey: ["ia-3pillar-report"],
    queryFn: async () => {
      return await AIInsightsService.generate3PillarReport();
    },
    staleTime: 15 * 60 * 1000, // 15 minutos
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await AIInsightsService.invalidateCache("productivity");
      await AIInsightsService.invalidateCache("financial");
      await AIInsightsService.invalidateCache("lead_intelligence");
      await refetch();
      toast.success("Relatório atualizado com sucesso");
    } catch (error) {
      toast.error("Erro ao atualizar relatório");
      console.error(error);
    } finally {
      setIsRefreshing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-gray-300 border-t-blue-500 rounded-full" />
          <p className="mt-4 text-muted-foreground">Gerando relatório de IA...</p>
        </div>
      </div>
    );
  }

  const statusConfig = {
    excellent: { label: "Excelente", color: "bg-green-500" },
    good: { label: "Bom", color: "bg-blue-500" },
    needs_attention: { label: "Atenção", color: "bg-yellow-500" },
    critical: { label: "Crítico", color: "bg-red-500" },
  };

  const statusInfo = statusConfig[report?.executive_summary.status || "good"];

  return (
    <div className="space-y-6">
      {/* Header com Status */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">IA Gerencial</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Análise inteligente de produtividade, financeiro e comercial
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge className={`${statusInfo.color} text-white`}>
            Status: {statusInfo.label}
          </Badge>
          <Button
            onClick={handleRefresh}
            disabled={isRefreshing}
            size="sm"
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Resumo Executivo */}
      {report?.executive_summary && (
        <Card className="glass border-white/10 bg-gradient-to-r from-blue-500/10 to-purple-500/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Resumo Executivo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="font-semibold mb-2">Métricas-chave:</h4>
              <ul className="space-y-1 text-sm">
                {report.executive_summary.key_metrics.map((metric, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-400" />
                    {metric}
                  </li>
                ))}
              </ul>
            </div>

            {report.executive_summary.urgent_actions.length > 0 && (
              <div>
                <h4 className="font-semibold mb-2 text-orange-400">Ações Urgentes:</h4>
                <ul className="space-y-1 text-sm">
                  {report.executive_summary.urgent_actions.map((action, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-orange-400" />
                      {action}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 3-Pilares Tabs */}
      <Tabs defaultValue="produtividade" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-white/5">
          <TabsTrigger value="produtividade">📊 Produtividade</TabsTrigger>
          <TabsTrigger value="financeiro">💰 Financeiro</TabsTrigger>
          <TabsTrigger value="comercial">🎯 Comercial</TabsTrigger>
        </TabsList>

        <TabsContent value="produtividade" className="mt-6">
          {report && <ProductivityPillar report={report.productivity} />}
        </TabsContent>

        <TabsContent value="financeiro" className="mt-6">
          {report && <FinancialPillar report={report.financial} />}
        </TabsContent>

        <TabsContent value="comercial" className="mt-6">
          {report && <LeadPillar report={report.leads} />}
        </TabsContent>
      </Tabs>
    </div>
  );
}
