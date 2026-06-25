import { useQuery } from "@tanstack/react-query";
import { Clock, CheckCircle, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

interface CaseStatusTimelineProps {
  processId?: string;
}

export function CaseStatusTimeline({ processId }: CaseStatusTimelineProps) {
  const { data: events, isLoading } = useQuery({
    queryKey: ["case-status-timeline", processId],
    queryFn: async () => {
      let query = supabase
        .from("events")
        .select("*")
        .eq("is_deleted", false)
        .order("event_date", { ascending: false });

      if (processId) {
        query = query.eq("process_id", processId);
      }

      const { data, error } = await query;
      if (error) {
        console.warn("Erro ao buscar timeline:", error);
        return [];
      }
      return data || [];
    },
  });

  const eventTypeLabels: Record<string, string> = {
    audiencia: "Audiência",
    pericia: "Perícia",
    sentenca: "Sentença",
    despacho: "Despacho",
    recurso: "Recurso",
    julgamento: "Julgamento",
    cumprimento: "Cumprimento de Sentença",
    outro: "Outro",
  };

  const eventTypeColors: Record<string, string> = {
    audiencia: "border-blue-500/30 bg-blue-500/10",
    pericia: "border-orange-500/30 bg-orange-500/10",
    sentenca: "border-green-500/30 bg-green-500/10",
    despacho: "border-purple-500/30 bg-purple-500/10",
    recurso: "border-yellow-500/30 bg-yellow-500/10",
    julgamento: "border-green-600/30 bg-green-600/10",
    cumprimento: "border-indigo-500/30 bg-indigo-500/10",
    outro: "border-gray-500/30 bg-gray-500/10",
  };

  if (isLoading) {
    return (
      <Card className="glass border-white/10">
        <CardHeader>
          <CardTitle>Linha do Tempo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin inline-block w-6 h-6 border-3 border-gray-300 border-t-blue-500 rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!events || events.length === 0) {
    return (
      <Card className="glass border-white/10">
        <CardHeader>
          <CardTitle>Linha do Tempo</CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-muted-foreground">Nenhum evento disponível</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Linha do Tempo
        </CardTitle>
        <CardDescription>{events.length} evento(s)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {(events as any[]).map((event, index) => (
            <div key={event.id} className="flex gap-4">
              {/* Timeline line and dot */}
              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-white/20 bg-white/5">
                  {event.event_type === "audiencia" ? (
                    <Clock className="h-4 w-4 text-blue-400" />
                  ) : event.event_type === "sentenca" ? (
                    <CheckCircle className="h-4 w-4 text-green-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-orange-400" />
                  )}
                </div>
                {index < events.length - 1 && (
                  <div className="w-0.5 h-16 bg-gradient-to-b from-white/20 to-transparent mt-2" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 py-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge
                      className={`border ${
                        eventTypeColors[event.event_type as keyof typeof eventTypeColors] ||
                        "border-gray-500/30 bg-gray-500/10"
                      }`}
                    >
                      {eventTypeLabels[event.event_type as keyof typeof eventTypeLabels] ||
                        event.event_type}
                    </Badge>
                    <p className="text-sm text-muted-foreground mt-2">
                      {new Date(event.event_date).toLocaleDateString("pt-BR")} às{" "}
                      {new Date(event.event_date).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>

                {event.description && (
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    {event.description}
                  </p>
                )}

                {event.notes && (
                  <div className="mt-2 p-2 bg-white/5 border border-white/10 rounded text-xs text-muted-foreground">
                    <p className="font-medium mb-1">Observações:</p>
                    <p>{event.notes}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="mt-6 p-3 bg-white/5 border border-white/10 rounded">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold">Evento Mais Recente:</span>{" "}
            {eventTypeLabels[(events[0] as any)?.event_type as keyof typeof eventTypeLabels] ||
              (events[0] as any)?.event_type}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            <span className="font-semibold">Data:</span>{" "}
            {new Date((events[0] as any)?.event_date).toLocaleDateString("pt-BR")}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
