import { AlertTriangle, TrendingUp, Wallet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { FinancialForecastReport } from "@/lib/ai-insights-types";
import { ProgressBar } from "../shared/ProgressBar";

interface FinancialPillarProps {
  report: FinancialForecastReport;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(value);
};

export function FinancialPillar({ report }: FinancialPillarProps) {
  const { days_30, days_90, days_365 } = report.forecasts;

  return (
    <div className="space-y-6">
      {/* Forecast Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">Previsão 30 dias</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">
              {formatCurrency(days_30.revenue_predicted)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {days_30.growth_percentage > 0 ? "+" : ""}{days_30.growth_percentage.toFixed(1)}% vs baseline
            </p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">Previsão 90 dias</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">
              {formatCurrency(days_90.revenue_predicted)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {days_90.growth_percentage > 0 ? "+" : ""}{days_90.growth_percentage.toFixed(1)}% vs baseline
            </p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">Previsão 365 dias</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">
              {formatCurrency(days_365.revenue_predicted)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {days_365.growth_percentage > 0 ? "+" : ""}{days_365.growth_percentage.toFixed(1)}% vs baseline
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Risco de Inadimplência */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: "30 dias", data: days_30 },
          { label: "90 dias", data: days_90 },
          { label: "365 dias", data: days_365 },
        ].map((item) => (
          <Card
            key={item.label}
            className={`glass border-white/10 ${
              item.data.default_risk_level === "high"
                ? "bg-red-500/10"
                : item.data.default_risk_level === "medium"
                  ? "bg-yellow-500/10"
                  : "bg-green-500/10"
            }`}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center justify-between">
                <span>Risco de Inadimplência</span>
                <Badge
                  variant="outline"
                  className={
                    item.data.default_risk_level === "high"
                      ? "border-red-500/30 text-red-400"
                      : item.data.default_risk_level === "medium"
                        ? "border-yellow-500/30 text-yellow-400"
                        : "border-green-500/30 text-green-400"
                  }
                >
                  {item.data.default_risk_level === "high"
                    ? "Alto"
                    : item.data.default_risk_level === "medium"
                      ? "Médio"
                      : "Baixo"}
                </Badge>
              </CardTitle>
              <CardDescription>{item.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <ProgressBar
                value={item.data.default_risk}
                label={`${item.data.default_risk.toFixed(1)}% de risco`}
                color={
                  item.data.default_risk_level === "high"
                    ? "red"
                    : item.data.default_risk_level === "medium"
                      ? "orange"
                      : "green"
                }
              />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Contratos em Risco */}
      {days_30.at_risk_contracts.count > 0 && (
        <Card className="glass border-white/10 bg-red-500/10 border-red-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="h-5 w-5" />
              Contratos em Risco
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-2xl font-bold text-red-400">{days_30.at_risk_contracts.count}</p>
                <p className="text-xs text-muted-foreground">Contratos em risco</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-400">
                  {formatCurrency(days_30.at_risk_contracts.total_value)}
                </p>
                <p className="text-xs text-muted-foreground">Valor total em risco</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-400">
                  {days_30.at_risk_contracts.days_overdue_avg.toFixed(0)} dias
                </p>
                <p className="text-xs text-muted-foreground">Atraso médio</p>
              </div>
            </div>

            {days_30.recommendation && (
              <div className="mt-4 p-3 bg-orange-500/10 border border-orange-500/20 rounded text-sm">
                <p className="font-semibold text-orange-400 mb-1">Recomendação:</p>
                <p>{days_30.recommendation}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tendência Geral */}
      {report.overall_trend && (
        <Card className="glass border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Tendência Geral
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div>
                <p className="text-xl font-bold">
                  {report.overall_trend === "up"
                    ? "📈 Crescimento"
                    : report.overall_trend === "down"
                      ? "📉 Redução"
                      : "➡️ Estável"}
                </p>
                <p className="text-sm text-muted-foreground">Baseado em últimos 90 dias</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
