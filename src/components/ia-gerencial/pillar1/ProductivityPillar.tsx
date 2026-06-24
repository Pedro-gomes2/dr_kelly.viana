import { AlertTriangle, TrendingUp, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TeamProductivityReport } from "@/lib/ai-insights-types";
import { ProgressBar } from "../shared/ProgressBar";

interface ProductivityPillarProps {
  report: TeamProductivityReport;
}

export function ProductivityPillar({ report }: ProductivityPillarProps) {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Tarefas Concluídas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-400">
              {report.team_members.reduce((sum, m) => sum + m.tasks_completed, 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Últimos 30 dias</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Tarefas em Atraso</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-400">
              {report.team_members.reduce((sum, m) => sum + m.tasks_overdue, 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Requerem atenção</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Gargalo Principal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-semibold">{report.most_blocked_area || "N/A"}</div>
            <p className="text-xs text-muted-foreground mt-2">Área mais impactada</p>
          </CardContent>
        </Card>
      </div>

      {/* Melhor Performer */}
      {report.top_performer && (
        <Card className="glass border-white/10 bg-gradient-to-r from-green-500/10 to-emerald-500/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Melhor Performer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{report.top_performer.name}</p>
                <p className="text-sm text-muted-foreground">Pontuação: {report.top_performer.efficiency_score}/100</p>
              </div>
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                ⭐ {report.top_performer.efficiency_score}%
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Time breakdown */}
      {report.team_members.length > 0 && (
        <Card className="glass border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Desempenho por Membro
            </CardTitle>
            <CardDescription>Análise individual do período</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {report.team_members.map((member) => (
              <div key={member.team_member_id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{member.team_member_name}</p>
                  <Badge
                    variant="outline"
                    className={
                      member.efficiency_score >= 80
                        ? "border-green-500/30 text-green-400"
                        : member.efficiency_score >= 60
                          ? "border-yellow-500/30 text-yellow-400"
                          : "border-red-500/30 text-red-400"
                    }
                  >
                    {member.efficiency_score}/100
                  </Badge>
                </div>

                <ProgressBar
                  value={member.efficiency_score}
                  label={`${member.tasks_completed} concluídas • ${member.tasks_overdue} em atraso`}
                />

                {member.bottleneck_severity === "high" && (
                  <div className="flex items-start gap-2 text-xs text-orange-400 bg-orange-500/10 p-2 rounded">
                    <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span>Gargalo em {member.bottleneck_area}: {member.recommendation}</span>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
