import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { X, Edit2, Plus, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EditDialogButton, type EditFieldConfig } from "@/components/EditDialog";
import { DeleteButton } from "@/components/delete-button";
import { NewTaskDialog } from "@/components/NewTaskDialog";
import { NewEventDialog } from "@/components/NewEventDialog";
import { PROCESS_STATUS_META, type ProcessStatus } from "@/lib/operational";
import { formatDate, formatCurrency } from "@/lib/dashboards";

interface ProcessDetailPanelProps {
  processId: string;
  onClose: () => void;
}

export function ProcessDetailPanel({ processId, onClose }: ProcessDetailPanelProps) {
  const [newTaskDialogOpen, setNewTaskDialogOpen] = useState(false);
  const [newEventDialogOpen, setNewEventDialogOpen] = useState(false);

  const { data: process, isLoading } = useQuery({
    queryKey: ["process", processId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("processes")
        .select("*")
        .eq("id", processId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: relatedTasks = [] } = useQuery({
    queryKey: ["tasks", "process", processId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("process_id", processId)
        .eq("is_deleted", false);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: relatedEvents = [] } = useQuery({
    queryKey: ["events", "process", processId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("process_id", processId)
        .eq("is_deleted", false);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: responsible } = useQuery({
    queryKey: ["user", process?.responsible_id],
    queryFn: async () => {
      if (!process?.responsible_id) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", process.responsible_id)
        .single();
      if (error) return null;
      return data;
    },
    enabled: !!process?.responsible_id,
  });

  if (isLoading || !process) {
    return (
      <div className="glass rounded-2xl p-6 h-full flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  const meta = PROCESS_STATUS_META[process.status];
  const editFields: EditFieldConfig[] = [
    { name: "cnj_number", label: "Nº CNJ", type: "text" },
    { name: "internal_number", label: "Nº Interno", type: "text" },
    { name: "area", label: "Área / Especialidade", type: "text" },
    { name: "court", label: "Tribunal / Vara", type: "text" },
    { name: "jurisdiction", label: "Comarca", type: "text" },
    { name: "adverse_party", label: "Parte Adversa", type: "text" },
    { name: "case_value", label: "Valor da Causa", type: "number" },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: (Object.keys(PROCESS_STATUS_META) as ProcessStatus[]).map((k) => ({
        value: k,
        label: PROCESS_STATUS_META[k].label,
      })),
    },
    { name: "next_deadline", label: "Próximo Prazo", type: "date" },
    {
      name: "responsible_id",
      label: "Responsável",
      type: "user-select",
      userSelectTable: "profiles",
      userSelectLabelCol: "full_name",
    },
    { name: "notes", label: "Observações", type: "textarea", rows: 4 },
  ];

  return (
    <div className="glass rounded-2xl overflow-hidden flex flex-col max-h-[calc(100vh-300px)]">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 p-4 border-b border-white/10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg truncate">
              {process.cnj_number || process.internal_number || "Processo sem nº"}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              {process.court || "Tribunal não informado"}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <DeleteButton
              table="processes"
              id={processId}
              name={process.cnj_number || process.internal_number}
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
        {/* Status e Badge */}
        <div className="flex items-center gap-2">
          <Badge className={meta.tone}>{meta.label}</Badge>
          {process.case_value && (
            <span className="text-xs font-semibold text-emerald-400">
              {formatCurrency(process.case_value)}
            </span>
          )}
        </div>

        {/* Informações Principais */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <span className="text-muted-foreground">Parte Adversa:</span>
              <p>{process.adverse_party || "—"}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Área:</span>
              <p>{process.area || "—"}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Próximo Prazo:</span>
              <p>
                {process.next_deadline ? formatDate(process.next_deadline) : "Não definido"}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Responsável:</span>
              <p className="font-medium">{responsible?.full_name || "Não atribuído"}</p>
              {responsible?.phone && (
                <p className="text-xs text-muted-foreground">{responsible.phone}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tarefas Relacionadas */}
        {relatedTasks.length > 0 && (
          <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Tarefas ({relatedTasks.length})</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => setNewTaskDialogOpen(true)}
                  title="Criar nova tarefa"
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {relatedTasks.slice(0, 3).map((task) => (
                <div
                  key={task.id}
                  className="text-xs p-2 rounded bg-white/5 border border-white/5 hover:bg-white/10 cursor-pointer transition"
                >
                  <p className="font-medium truncate">{task.title}</p>
                  <p className="text-muted-foreground">{task.status}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Eventos Relacionados */}
        {relatedEvents.length > 0 && (
          <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Eventos ({relatedEvents.length})</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => setNewEventDialogOpen(true)}
                  title="Criar novo evento"
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {relatedEvents.slice(0, 3).map((event) => (
                <div
                  key={event.id}
                  className="text-xs p-2 rounded bg-white/5 border border-white/5 hover:bg-white/10 cursor-pointer transition"
                >
                  <p className="font-medium truncate">{event.title}</p>
                  <p className="text-muted-foreground">{formatDate(event.starts_at)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Notas */}
        {process.notes && (
          <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Observações</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {process.notes}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Footer com Ações */}
      <div className="border-t border-white/10 p-4 space-y-2 bg-white/5">
        <EditDialogButton
          title="Editar Processo"
          description="Atualize as informações do processo jurídico"
          tableName="processes"
          record={process}
          fields={editFields}
          label="Editar Detalhes"
          size="sm"
          variant="default"
        />
      </div>

      {/* Diálogos de criação */}
      <NewTaskDialog
        open={newTaskDialogOpen}
        onOpenChange={setNewTaskDialogOpen}
        defaultProcessId={processId}
      />
      <NewEventDialog
        open={newEventDialogOpen}
        onOpenChange={setNewEventDialogOpen}
        defaultProcessId={processId}
      />
    </div>
  );
}
