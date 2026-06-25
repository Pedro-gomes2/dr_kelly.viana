import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Edit2, Check, Clock, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EditDialogButton, type EditFieldConfig } from "@/components/EditDialog";
import { DeleteButton } from "@/components/delete-button";
import { PRIORITY_META, TASK_STATUS_META, type TaskPriority, type TaskStatus } from "@/lib/operational";
import { formatDate } from "@/lib/dashboards";
import { toast } from "sonner";

interface TaskDetailPanelProps {
  taskId: string;
  onClose: () => void;
}

export function TaskDetailPanel({ taskId, onClose }: TaskDetailPanelProps) {
  const qc = useQueryClient();

  const { data: task, isLoading } = useQuery({
    queryKey: ["task", taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("id", taskId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: assignedUser } = useQuery({
    queryKey: ["user", task?.assigned_to],
    queryFn: async () => {
      if (!task?.assigned_to) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", task.assigned_to)
        .single();
      if (error) return null;
      return data;
    },
    enabled: !!task?.assigned_to,
  });

  const { data: relatedProcess } = useQuery({
    queryKey: ["process", task?.process_id],
    queryFn: async () => {
      if (!task?.process_id) return null;
      const { data, error } = await supabase
        .from("processes")
        .select("id, cnj_number, internal_number, court")
        .eq("id", task.process_id)
        .single();
      if (error) return null;
      return data;
    },
    enabled: !!task?.process_id,
  });

  // Mutations
  const completeTask = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("tasks")
        .update({ status: "done", completed_at: new Date().toISOString() })
        .eq("id", taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Tarefa marcada como concluída");
      qc.invalidateQueries({ queryKey: ["task", taskId] });
      qc.invalidateQueries({ queryKey: ["client-tasks"] });
      onClose();
    },
    onError: () => toast.error("Erro ao concluir tarefa"),
  });

  const reopenTask = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("tasks")
        .update({ status: "todo", completed_at: null })
        .eq("id", taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Tarefa reabererta");
      qc.invalidateQueries({ queryKey: ["task", taskId] });
      qc.invalidateQueries({ queryKey: ["client-tasks"] });
    },
    onError: () => toast.error("Erro ao reabrir tarefa"),
  });

  if (isLoading || !task) {
    return (
      <div className="glass rounded-2xl p-6 h-full flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  const priorityMeta = PRIORITY_META[task.priority];
  const statusMeta = TASK_STATUS_META[task.status];
  const isOverdue = task.due_at && new Date(task.due_at) < new Date() && task.status !== "done";

  const editFields: EditFieldConfig[] = [
    { name: "title", label: "Título", type: "text", required: true },
    { name: "description", label: "Descrição", type: "textarea", rows: 3 },
    {
      name: "priority",
      label: "Prioridade",
      type: "select",
      options: Object.keys(PRIORITY_META).map((k) => ({
        value: k,
        label: PRIORITY_META[k as TaskPriority].label,
      })),
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: Object.keys(TASK_STATUS_META).map((k) => ({
        value: k,
        label: TASK_STATUS_META[k as TaskStatus].label,
      })),
    },
    { name: "due_at", label: "Prazo", type: "date" },
    { name: "sla_hours", label: "SLA (horas)", type: "number" },
    {
      name: "assigned_to",
      label: "Responsável",
      type: "user-select",
      userSelectTable: "profiles",
      userSelectLabelCol: "full_name",
    },
  ];

  return (
    <div className="glass rounded-2xl overflow-hidden flex flex-col max-h-[calc(100vh-300px)]">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600/20 to-purple-600/20 p-4 border-b border-white/10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg truncate">{task.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">
              {relatedProcess
                ? `${relatedProcess.cnj_number || relatedProcess.internal_number} - ${relatedProcess.court}`
                : "Sem processo vinculado"}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <DeleteButton
              table="tasks"
              id={taskId}
              name={task.title}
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
        {/* Status e Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className={statusMeta.tone}>{statusMeta.label}</Badge>
          <Badge variant="outline" className={priorityMeta.tone}>
            {priorityMeta.label}
          </Badge>
          {isOverdue && (
            <Badge variant="destructive" className="gap-1">
              <AlertCircle className="h-3 w-3" /> VENCIDA
            </Badge>
          )}
        </div>

        {/* Informações Principais */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <span className="text-muted-foreground">Responsável:</span>
              <p className="font-medium">{assignedUser?.full_name || "Não atribuído"}</p>
              {assignedUser?.phone && (
                <p className="text-xs text-muted-foreground">{assignedUser.phone}</p>
              )}
            </div>
            <div>
              <span className="text-muted-foreground">Prazo:</span>
              <p>
                {task.due_at ? formatDate(task.due_at) : "Sem prazo"}
                {isOverdue && <span className="ml-2 text-xs text-red-400">({task.due_at})</span>}
              </p>
            </div>
            {task.sla_hours && (
              <div>
                <span className="text-muted-foreground">SLA:</span>
                <p>{task.sla_hours}h</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Descrição */}
        {task.description && (
          <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Descrição</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {task.description}
            </CardContent>
          </Card>
        )}

        {/* Processo Relacionado */}
        {relatedProcess && (
          <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Processo Vinculado</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs p-3 rounded bg-white/5 border border-white/5 hover:bg-white/10 cursor-pointer transition">
                <p className="font-medium">
                  {relatedProcess.cnj_number || relatedProcess.internal_number || "Sem número"}
                </p>
                <p className="text-muted-foreground">{relatedProcess.court}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Footer com Ações */}
      <div className="border-t border-white/10 p-4 space-y-2 bg-white/5">
        {task.status === "done" ? (
          <Button
            onClick={() => reopenTask.mutate()}
            disabled={reopenTask.isPending}
            size="sm"
            className="w-full"
            variant="outline"
          >
            <Clock className="h-4 w-4 mr-2" />
            Reabrir
          </Button>
        ) : (
          <Button
            onClick={() => completeTask.mutate()}
            disabled={completeTask.isPending}
            size="sm"
            className="w-full gradient-neon text-white"
          >
            <Check className="h-4 w-4 mr-2" />
            Marcar Concluída
          </Button>
        )}

        <EditDialogButton
          title="Editar Tarefa"
          description="Atualize título, prioridade, prazo e responsável"
          tableName="tasks"
          record={task}
          fields={editFields}
          label="Editar Detalhes"
          size="sm"
          variant="default"
        />
      </div>
    </div>
  );
}
