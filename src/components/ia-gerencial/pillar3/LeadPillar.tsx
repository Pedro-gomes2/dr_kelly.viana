import { TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { LeadIntelligenceReport, LeadStageInsight } from "@/lib/ai-insights-types";
import { ProgressBar } from "../shared/ProgressBar";

interface LeadPillarProps {
  report: LeadIntelligenceReport;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(value);
};

const stageLabels: Record<string, string> = {
  "prospect": "🎯 Prospect",
  "qualified": "👥 Qualificado",
  "proposal": "📋 Proposta",
  "negotiation": "🤝 Negociação",
  "closed_won": "✅ Ganho",
  "closed_lost": "❌ Perdido",
};

export function LeadPillar({ report }: LeadPillarProps) {
  const totalLeads = report.funnel.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="space-y-6">
      {/* Taxa de Conversão Geral */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Total de Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-400">{totalLeads}</div>
            <p className="text-xs text-muted-foreground mt-2">No período</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Taxa de Conversão</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-400">
              {(report.overall_conversion_rate * 100).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {report.conversion_quality === "high"
                ? "⬆️ Excelente"
                : report.conversion_quality === "medium"
                  ? "➡️ Média"
                  : "⬇️ Baixa"}
            </p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Pipeline Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-400">
              {formatCurrency(
                report.funnel.reduce((sum, s) => sum + s.total_value, 0)
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Em todas as fases</p>
          </CardContent>
        </Card>
      </div>

      {/* Funil de Conversão */}
      {report.funnel.length > 0 && (
        <Card className="glass border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Funil de Conversão
            </CardTitle>
            <CardDescription>Fluxo de leads entre os estágios</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {report.funnel.map((stage: LeadStageInsight, index) => {
              const previousCount = index > 0 ? report.funnel[index - 1].count : stage.count;
              const conversionToNext =
                previousCount > 0 ? ((stage.count / previousCount) * 100).toFixed(1) : "N/A";

              return (
                <div key={stage.stage} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">{stageLabels[stage.stage] || stage.stage}</h4>
                    <Badge
                      variant="outline"
                      className="border-blue-500/30 text-blue-400 bg-blue-500/10"
                    >
                      {stage.count} leads
                    </Badge>
                  </div>

                  <ProgressBar
                    value={stage.conversion_rate * 100}
                    label={`${formatCurrency(stage.total_value)} • ${stage.avg_cycle_days} dias médio`}
                    color="blue"
                  />

                  {index > 0 && typeof conversionToNext === "string" && (
                    <p className="text-xs text-muted-foreground">
                      Conversão da fase anterior: {conversionToNext}%
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Motivo Principal de Perda */}
      {report.top_loss_reason_across_funnel && (
        <Card className="glass border-white/10 bg-orange-500/10 border-orange-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-400">
              <AlertTriangle className="h-5 w-5" />
              Principal Causa de Perda
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="font-semibold">{report.top_loss_reason_across_funnel}</p>
            <p className="text-sm text-muted-foreground">
              Esta é a razão mais frequente de leads chegarem à fase "Perdido"
            </p>
          </CardContent>
        </Card>
      )}

      {/* Maior Oportunidade */}
      {report.biggest_opportunity && (
        <Card className="glass border-white/10 bg-green-500/10 border-green-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-400">
              <CheckCircle className="h-5 w-5" />
              Maior Oportunidade
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="font-semibold">
              {stageLabels[report.biggest_opportunity.stage] || report.biggest_opportunity.stage}
            </p>
            <p className="text-sm">{report.biggest_opportunity.reason}</p>
          </CardContent>
        </Card>
      )}

      {/* Ações Urgentes */}
      {report.urgent_actions.length > 0 && (
        <Card className="glass border-white/10">
          <CardHeader>
            <CardTitle>Ações Urgentes</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {report.urgent_actions.map((action, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm">
                  <span className="w-2 h-2 rounded-full bg-orange-400 mt-1.5 flex-shrink-0" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
