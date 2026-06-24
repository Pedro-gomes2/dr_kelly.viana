import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatCurrency } from "@/lib/dashboards";
import { User, Clock, CheckCircle, AlertCircle } from "lucide-react";

interface InstallmentAuditLogProps {
  clientId: string;
}

export function InstallmentAuditLog({ clientId }: InstallmentAuditLogProps) {
  const { data: auditLog = [] } = useQuery({
    queryKey: ["installment-audit", clientId],
    queryFn: async () => {
      // Buscar todos os audit logs relacionados a parcelas deste cliente
      const { data, error } = await supabase
        .from("audit_logs")
        .select("*")
        .eq("client_id", clientId)
        .in("table_name", ["installments"])
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) return [];
      return data || [];
    },
  });

  const getActionIcon = (action: string) => {
    switch (action) {
      case "UPDATE":
        return <Clock className="h-4 w-4 text-blue-500" />;
      case "INSERT":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "DELETE":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case "UPDATE":
        return "Alterado";
      case "INSERT":
        return "Criado";
      case "DELETE":
        return "Deletado";
      default:
        return action;
    }
  };

  const getStatusBadge = (data: any) => {
    if (data?.status === "paga") {
      return <Badge className="bg-green-500">Pago</Badge>;
    } else if (data?.status === "atrasada") {
      return <Badge variant="destructive">Atrasado</Badge>;
    } else if (data?.status === "pendente") {
      return <Badge variant="secondary">Pendente</Badge>;
    }
    return null;
  };

  if (auditLog.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Histórico de Mudanças</CardTitle>
          <CardDescription>Quem alterou e quando</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground text-center py-8">
            Nenhuma alteração registrada
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Histórico de Mudanças</CardTitle>
        <CardDescription>Últimas 20 alterações em parcelas</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {auditLog.map((log) => {
            const newData = log.new_values || {};
            const oldData = log.old_values || {};

            return (
              <div key={log.id} className="glass rounded-lg p-3 border border-white/5">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{getActionIcon(log.action)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-sm font-semibold">
                        {getActionLabel(log.action)}
                      </span>
                      {getStatusBadge(newData)}
                      {newData.amount && (
                        <span className="text-xs font-mono text-muted-foreground">
                          {formatCurrency(newData.amount)}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-muted-foreground space-y-1">
                      {log.action === "UPDATE" && oldData.status && newData.status && (
                        <div>
                          Status: <span className="text-white">{oldData.status}</span> →{" "}
                          <span className="text-white">{newData.status}</span>
                        </div>
                      )}
                      {newData.paid_at && (
                        <div>
                          Pago em: <span className="text-white">{formatDate(newData.paid_at)}</span>
                        </div>
                      )}
                      {log.changed_by && (
                        <div className="flex items-center gap-1 mt-2 pt-2 border-t border-white/5">
                          <User className="h-3 w-3" />
                          <span>Por: <span className="text-white">{log.changed_by}</span></span>
                        </div>
                      )}
                      <div className="text-[10px] opacity-60">
                        {formatDate(log.created_at)} às {new Date(log.created_at).toLocaleTimeString("pt-BR")}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
