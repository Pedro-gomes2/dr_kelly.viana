import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DeleteOptions {
  table: "processes" | "tasks" | "clients" | "contracts" | "documents" | "events" | "leads";
  id: string;
  name?: string;
  onSuccess?: () => void;
}

export function useDelete() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ table, id }: DeleteOptions) => {
      const { error } = await supabase
        .from(table)
        .update({ is_deleted: true })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: (_, { table, name, onSuccess }) => {
      const tableLabels: Record<string, string> = {
        processes: "Processo",
        tasks: "Tarefa",
        clients: "Cliente",
        contracts: "Contrato",
        documents: "Documento",
        events: "Evento",
        leads: "Lead",
      };

      toast.success(
        `${tableLabels[table]}${name ? ` "${name}"` : ""} deletado com sucesso`
      );

      // Invalidar queries relevantes
      queryClient.invalidateQueries({ queryKey: [table] });
      queryClient.invalidateQueries({ queryKey: [`${table}-detail`] });
      queryClient.invalidateQueries({ queryKey: ["all-data"] });

      // Delay para permitir que React finalize a renderização antes de navegar
      setTimeout(() => {
        onSuccess?.();
      }, 300);
    },
    onError: (error) => {
      console.error("Erro ao deletar:", error);
      toast.error("Erro ao deletar. Tente novamente.");
    },
  });
}
