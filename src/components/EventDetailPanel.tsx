import { useQuery } from "@tanstack/react-query";
import { X, Edit2, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EditDialogButton, type EditFieldConfig } from "@/components/EditDialog";
import { DeleteButton } from "@/components/delete-button";
import { formatDate } from "@/lib/dashboards";
import { EVENT_TYPE_META } from "@/lib/operational";

interface EventDetailPanelProps {
  eventId: string;
  onClose: () => void;
}

export function EventDetailPanel({ eventId, onClose }: EventDetailPanelProps) {
  const { data: event, isLoading } = useQuery({
    queryKey: ["event", eventId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: owner } = useQuery({
    queryKey: ["user", event?.owner_id],
    queryFn: async () => {
      if (!event?.owner_id) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", event.owner_id)
        .single();
      if (error) return null;
      return data;
    },
    enabled: !!event?.owner_id,
  });

  if (isLoading || !event) {
    return (
      <div className="glass rounded-2xl p-6 h-full flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  const eventMeta = EVENT_TYPE_META[event.type];
  const startTime = new Date(event.starts_at);
  const endTime = new Date(event.ends_at);
  const isToday = startTime.toDateString() === new Date().toDateString();
  const isPast = endTime < new Date();

  const editFields: EditFieldConfig[] = [
    { name: "title", label: "Título", type: "text", required: true },
    { name: "description", label: "Descrição", type: "textarea", rows: 3 },
    { name: "location", label: "Local", type: "text" },
    {
      name: "type",
      label: "Tipo",
      type: "select",
      options: Object.entries(EVENT_TYPE_META).map(([key, val]) => ({
        value: key,
        label: val.label,
      })),
    },
    { name: "starts_at", label: "Início", type: "date" },
    { name: "ends_at", label: "Fim", type: "date" },
    { name: "all_day", label: "Dia inteiro", type: "text" },
  ];

  return (
    <div className="glass rounded-2xl overflow-hidden flex flex-col max-h-[calc(100vh-300px)]">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600/20 to-cyan-600/20 p-4 border-b border-white/10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg truncate">{event.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">
              {formatDate(event.starts_at)} {!event.all_day && `às ${startTime.getHours()}:${String(startTime.getMinutes()).padStart(2, '0')}`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <DeleteButton
              table="events"
              id={eventId}
              name={event.title}
              onSuccess={onClose}
              size="sm"
            />
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Conteúdo Scrollável */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Status Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className={eventMeta.tone}>{eventMeta.label}</Badge>
          {isToday && <Badge variant="outline">Hoje</Badge>}
          {isPast && <Badge variant="secondary">Passado</Badge>}
        </div>

        {/* Informações Principais */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <span className="text-muted-foreground">Início:</span>
              <p>{formatDate(event.starts_at)}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Fim:</span>
              <p>{formatDate(event.ends_at)}</p>
            </div>
            {event.location && (
              <div>
                <span className="text-muted-foreground">Local:</span>
                <p>{event.location}</p>
              </div>
            )}
            {owner && (
              <div>
                <span className="text-muted-foreground">Agendado para:</span>
                <p className="font-medium">{owner.full_name}</p>
                {owner.phone && <p className="text-xs text-muted-foreground">{owner.phone}</p>}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Descrição */}
        {event.description && (
          <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Descrição</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {event.description}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-white/10 p-4 space-y-2 bg-white/5">
        <EditDialogButton
          title="Editar Evento"
          description="Atualize data, hora e detalhes"
          tableName="events"
          record={event}
          fields={editFields}
          label="Editar Evento"
          size="sm"
          variant="default"
        />
      </div>
    </div>
  );
}
