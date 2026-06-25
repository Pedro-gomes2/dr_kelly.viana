import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Calendar, FileText, Scale, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

export function CourtDashboard() {
  // Fetch processes (substitui court_integrations)
  const { data: processes, isLoading: procLoading } = useQuery({
    queryKey: ["court-processes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("processes")
        .select("*")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Erro ao buscar processos:", error);
        return [];
      }
      return data || [];
    },
  });

  // Fetch events (substitui court_hearings)
  const { data: events } = useQuery({
    queryKey: ["court-events"],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("is_deleted", false)
        .gte("event_date", now)
        .order("event_date", { ascending: true });

      if (error) {
        console.warn("Erro ao buscar eventos:", error);
        return [];
      }
      return data || [];
    },
  });

  // Fetch documents para status
  const { data: documents } = useQuery({
    queryKey: ["court-documents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) {
        console.warn("Erro ao buscar documentos:", error);
        return [];
      }
      return data || [];
    },
  });

  const systemLabels: Record<string, string> = {
    cnj: "🏛️ CNJ",
    inss: "💼 INSS",
    tj: "⚖️ Tribunal Estadual",
    trt: "⚖️ TRT",
  };

  const processStatus = (processes || []).reduce(
    (acc, p: any) => {
      acc.total++;
      if (p.status === "active" || p.status === "synced") {
        acc.synced++;
      } else {
        acc.failed++;
      }
      return acc;
    },
    { total: 0, synced: 0, failed: 0 }
  );

  const upcomingEvents = (events || []).filter(
    (e: any) =>
      new Date(e.event_date) > new Date() &&
      new Date(e.event_date) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  );

  if (procLoading) {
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
      {/* Header */}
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
            <div className="text-3xl font-bold text-blue-400">{processStatus.total}</div>
            <p className="text-xs text-muted-foreground mt-2">Casos integrados</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Ativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-400">{processStatus.synced}</div>
            <p className="text-xs text-muted-foreground mt-2">Processos ativos</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Inativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-400">{processStatus.failed}</div>
            <p className="text-xs text-muted-foreground mt-2">Requerem atenção</p>
          </CardContent>
        </Card>

        <Card className="glass border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Eventos (7 dias)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-400">{upcomingEvents.length}</div>
            <p className="text-xs text-muted-foreground mt-2">Próxima semana</p>
          </CardContent>
        </Card>
      </div>

      {/* Processos Monitorados */}
      {processes && processes.length > 0 && (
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
              {(processes as any[]).map((process) => (
                <div
                  key={process.id}
                  className="flex items-start justify-between p-3 rounded-lg border border-white/10 bg-white/5"
                >
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{process.process_number}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {systemLabels[process.tribunal_type as keyof typeof systemLabels] ||
                          process.tribunal_type}
                      </Badge>
                      <p className="text-xs text-muted-foreground">
                        Status: <span className="font-medium capitalize">{process.status}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {process.status === "active" ? (
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                        ✓ Ativo
                      </Badge>
                    ) : (
                      <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                        ✗ Inativo
                      </Badge>
                    )}
                    {process.updated_at && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {new Date(process.updated_at).toLocaleDateString("pt-BR")}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Eventos Próximos */}
      {upcomingEvents.length > 0 && (
        <Card className="glass border-white/10 bg-orange-500/10 border-orange-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-400">
              <Calendar className="h-5 w-5" />
              Eventos Próximos (7 dias)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(upcomingEvents as any[]).map((event) => (
                <div key={event.id} className="flex items-start justify-between p-2 rounded bg-white/5">
                  <div>
                    <p className="text-sm font-medium">{event.event_type}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(event.event_date).toLocaleDateString("pt-BR")} às{" "}
                      {new Date(event.event_date).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      event.status === "scheduled"
                        ? "border-blue-500/30 text-blue-400"
                        : "border-green-500/30 text-green-400"
                    }
                  >
                    {event.status === "scheduled" ? "Agendado" : "Realizado"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documentos Recentes */}
      {documents && documents.length > 0 && (
        <Card className="glass border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Documentos Recentes
            </CardTitle>
            <CardDescription>Últimos documentos processados</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(documents as any[]).map((doc) => (
                <div key={doc.id} className="flex items-start gap-2 p-2 rounded bg-white/5">
                  <FileText className="h-4 w-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{doc.document_type}</p>
                    <p className="text-xs text-muted-foreground">{doc.file_name || "Sem nome"}</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-1">
                      {new Date(doc.created_at).toLocaleDateString("pt-BR")}{" "}
                      {new Date(doc.created_at).toLocaleTimeString("pt-BR", {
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
