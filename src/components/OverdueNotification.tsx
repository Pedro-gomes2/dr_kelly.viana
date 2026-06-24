import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatCurrency } from "@/lib/dashboards";

interface OverdueNotificationProps {
  clientId: string;
}

export function OverdueNotification({ clientId }: OverdueNotificationProps) {
  const { data: notifications = [] } = useQuery({
    queryKey: ["overdue-notifications", clientId],
    queryFn: async () => {
      const { data: installments, error } = await supabase
        .from("installments")
        .select("*")
        .eq("client_id", clientId)
        .in("status", ["pendente", "atrasada"]);

      if (error) return [];

      const now = new Date();
      const daysUntilDue = (dueDate: string) => {
        const due = new Date(dueDate);
        return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      };

      return (installments || [])
        .filter((i) => {
          const days = daysUntilDue(i.due_date);
          return days <= 5 && days >= -30; // Próximos 5 dias ou atrasados até 30 dias
        })
        .map((i) => ({
          ...i,
          daysUntilDue: daysUntilDue(i.due_date),
        }))
        .sort((a, b) => a.daysUntilDue - b.daysUntilDue);
    },
  });

  if (notifications.length === 0) {
    return null;
  }

  return (
    <Card className="bg-gradient-to-r from-amber-600/10 to-orange-600/10 border-amber-500/30 mb-4">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-amber-100 flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Parcelas com Vencimento Próximo
            </h3>
            <p className="text-xs text-amber-200/70 mt-1">
              {notifications.length} parcela(s) require sua atenção
            </p>

            <div className="mt-3 space-y-2">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className="flex items-center justify-between text-sm bg-white/5 p-2 rounded"
                >
                  <div className="flex-1">
                    <p className="text-amber-100">
                      Parcela #{notif.installment_number} -{" "}
                      <span className="font-mono">{formatCurrency(notif.amount || 0)}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Vence em: {formatDate(notif.due_date)}
                    </p>
                  </div>
                  <div className="text-right">
                    {notif.daysUntilDue < 0 ? (
                      <Badge variant="destructive" className="text-xs">
                        {Math.abs(notif.daysUntilDue)} dias atrasado
                      </Badge>
                    ) : notif.daysUntilDue === 0 ? (
                      <Badge className="bg-orange-500 text-xs">Vence hoje</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">
                        {notif.daysUntilDue} dias
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
