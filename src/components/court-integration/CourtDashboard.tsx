import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Calendar, FileText, Scale, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { CourtIntegration, CourtHearing, CourtCaseStatus } from "@/lib/court-integration-types";

export function CourtDashboard() {
  const { data: integrations, isLoading: integLoading } = useQuery({
    queryKey: ["court-integrations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("court_integrations")
        .select("*")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as CourtIntegration[];
    },
  });

  const { data: hearings } = useQuery({
    queryKey: ["court-hearings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("court_hearings")
        .select("*")
        .eq("is_deleted", false)
        .order("scheduled_date", { ascending: true });

      if (error) throw error;
      return data as CourtHearing[];
    },
  });

  const { data: caseStatuses } = useQuery({
    queryKey: ["court-case-statuses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("court_case_status")
        .select("*")
        .eq("is_deleted", false)
        .order("changed_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      return data as CourtCaseStatus[];
    },
  });

  const systemLabels: Record<string, string> = {
    cnj: "🏛️ CNJ",
    inss: "💼 INSS",
    tj: "⚖️ Tribunal Estadual",
    trt: "⚖️ TRT",
  };

  const systemStatus = (integrations || []).reduce(
    (acc, i) => {
      acc.total++;
      if (i.last_sync_status === "success") {
        acc.synced++;
      } else {
        acc.failed++;
      }
      return acc;
    },
    { total: 0, synced: 0, failed: 0 }
  );

  const upcomingHearings = (hearings || []).filter(
    (h) =>
      new Date(h.scheduled_date) > new Date() &&
      new Date(h.scheduled_date) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  );

  if (integLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-gray-300 border-t-blue-500 rounded-full" />
          <p className="mt-4 text-muted-foreground">Carregando integração com tribunais...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header com status */}
      <div>
        <h2 className="text-3xl font-bold">Integração com Tribunais</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Monitoramento de casos e processos integrados com CNJ, INSS, TJ/TRT
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Processos Monitorados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-400">{systemStatus.total}</div>
            <p className="text-xs text-muted-foreground mt-2">Casos integrados</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Sincronizados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-400">{systemStatus.synced}</div>
            <p className="text-xs text-muted-foreground mt-2">Última sync sucesso</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Erros de Sincronização</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-400">{systemStatus.failed}</div>
            <p className="text-xs text-muted-foreground mt-2">Requerem atenção</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Audiências (7 dias)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-400">{upcomingHearings.length}</div>
            <p className="text-xs text-muted-foreground mt-2">Próximas semana</p>
          </CardContent>
        </Card>
      </div>

      {/* Processos Monitorados */}
      {integrations && integrations.length > 0 && (
        <Card className="glass border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5" />
              Processos Monitorados
            </CardTitle>
            <CardDescription>Casos integrados com tribunal</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {integrations.map((integration) => (
                <div
                  key={integration.id}
                  className="flex items-start justify-between p-3 rounded-lg border border-white/10 bg-white/5"
                >
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{integration.process_number}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {systemLabels[integration.court_system as keyof typeof systemLabels] ||
                          integration.court_system}
                      </Badge>
                      <p className="text-xs text-muted-foreground">
                        Status: <span className="font-medium capitalize">{integration.sync_status}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {integration.last_sync_status === "success" ? (
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                        ✓ Sincronizado
                      </Badge>
                    ) : (
                      <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                        ✗ Erro
                      </Badge>
                    )}
                    {integration.last_sync_at && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {new Date(integration.last_sync_at).toLocaleDateString("pt-BR")}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Audiências Próximas */}
      {upcomingHearings.length > 0 && (
        <Card className="glass border-white/10 bg-orange-500/10 border-orange-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-400">
              <Calendar className="h-5 w-5" />
              Audiências Próximas (7 dias)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {upcomingHearings.map((hearing) => (
                <div key={hearing.id} className="flex items-start justify-between p-2 rounded bg-white/5">
                  <div>
                    <p className="text-sm font-medium">{hearing.type}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(hearing.scheduled_date).toLocaleDateString("pt-BR")} às{" "}
                      {new Date(hearing.scheduled_date).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      hearing.status === "scheduled"
                        ? "border-blue-500/30 text-blue-400"
                        : "border-green-500/30 text-green-400"
                    }
                  >
                    {hearing.status === "scheduled" ? "Agendada" : "Realizada"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Últimas Alterações de Status */}
      {caseStatuses && caseStatuses.length > 0 && (
        <Card className="glass border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Últimas Alterações de Status
            </CardTitle>
            <CardDescription>Histórico dos casos monitorados</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {caseStatuses.map((status) => (
                <div key={status.id} className="flex items-start gap-2 p-2 rounded bg-white/5">
                  <FileText className="h-4 w-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-sm font-medium capitalize">{status.status}</p>
                    <p className="text-xs text-muted-foreground">{status.description || "Sem descrição"}</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-1">
                      {new Date(status.changed_at).toLocaleDateString("pt-BR")}{" "}
                      {new Date(status.changed_at).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
