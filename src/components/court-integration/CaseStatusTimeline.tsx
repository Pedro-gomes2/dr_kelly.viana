import { useQuery } from "@tanstack/react-query";
import { Clock, CheckCircle, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { CourtCaseStatus } from "@/lib/court-integration-types";

interface CaseStatusTimelineProps {
  processNumber?: string;
}

export function CaseStatusTimeline({ processNumber }: CaseStatusTimelineProps) {
  const { data: caseStatuses, isLoading } = useQuery({
    queryKey: ["case-status-timeline", processNumber],
    queryFn: async () => {
      let query = supabase
        .from("court_case_status")
        .select("*")
        .eq("is_deleted", false)
        .order("changed_at", { ascending: false });

      if (processNumber) {
        query = query.eq("process_number", processNumber);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as CourtCaseStatus[];
    },
  });

  const statusIcons: Record<string, React.ReactNode> = {
    opened: <Clock className="h-4 w-4 text-blue-400" />,
    in_progress: <Clock className="h-4 w-4 text-orange-400" />,
    awaiting_judgment: <AlertCircle className="h-4 w-4 text-yellow-400" />,
    judged: <CheckCircle className="h-4 w-4 text-green-400" />,
    appealed: <AlertCircle className="h-4 w-4 text-purple-400" />,
    concluded: <CheckCircle className="h-4 w-4 text-green-500" />,
    archived: <Clock className="h-4 w-4 text-gray-400" />,
  };

  const statusLabels: Record<string, string> = {
    opened: "Aberto",
    in_progress: "Em Andamento",
    awaiting_judgment: "Aguardando Sentença",
    judged: "Julgado",
    appealed: "Recurso",
    concluded: "Concluído",
    archived: "Arquivado",
  };

  const statusColors: Record<string, string> = {
    opened: "border-blue-500/30 bg-blue-500/10",
    in_progress: "border-orange-500/30 bg-orange-500/10",
    awaiting_judgment: "border-yellow-500/30 bg-yellow-500/10",
    judged: "border-green-500/30 bg-green-500/10",
    appealed: "border-purple-500/30 bg-purple-500/10",
    concluded: "border-green-600/30 bg-green-600/10",
    archived: "border-gray-500/30 bg-gray-500/10",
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

  if (!caseStatuses || caseStatuses.length === 0) {
    return (
      <Card className="glass border-white/10">
        <CardHeader>
          <CardTitle>Linha do Tempo</CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-muted-foreground">Nenhum histórico de status disponível</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Linha do Tempo do Caso
        </CardTitle>
        <CardDescription>{caseStatuses.length} alteração(ões) de status</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {caseStatuses.map((status, index) => (
            <div key={status.id} className="flex gap-4">
              {/* Timeline line and dot */}
              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-white/20 bg-white/5">
                  {statusIcons[status.status as keyof typeof statusIcons] || (
                    <Clock className="h-4 w-4" />
                  )}
                </div>
                {index < caseStatuses.length - 1 && (
                  <div className="w-0.5 h-16 bg-gradient-to-b from-white/20 to-transparent mt-2" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 py-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge
                      className={`border ${statusColors[status.status as keyof typeof statusColors]}`}
                    >
                      {statusLabels[status.status as keyof typeof statusLabels] ||
                        status.status}
                    </Badge>
                    <p className="text-sm text-muted-foreground mt-2">
                      {new Date(status.changed_at).toLocaleDateString("pt-BR")} às{" "}
                      {new Date(status.changed_at).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  {status.source && (
                    <Badge variant="outline" className="text-[10px] py-0.5">
                      {status.source}
                    </Badge>
                  )}
                </div>

                {status.description && (
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    {status.description}
                  </p>
                )}

                {status.judge_name && (
                  <p className="text-xs text-muted-foreground mt-1">
                    👨‍⚖️ Juiz: {status.judge_name}
                  </p>
                )}

                {status.notes && (
                  <div className="mt-2 p-2 bg-white/5 border border-white/10 rounded text-xs text-muted-foreground">
                    <p className="font-medium mb-1">Observações:</p>
                    <p>{status.notes}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="mt-6 p-3 bg-white/5 border border-white/10 rounded">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold">Status Atual:</span>{" "}
            {statusLabels[
              caseStatuses[0]?.status as keyof typeof statusLabels
            ] || caseStatuses[0]?.status}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            <span className="font-semibold">Última Alteração:</span>{" "}
            {new Date(caseStatuses[0]?.changed_at).toLocaleDateString("pt-BR")}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
