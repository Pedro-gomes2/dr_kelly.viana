import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DeleteOptions {
  table: "processes" | "tasks" | "clients" | "contracts" | "documents";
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
        .update({ is_deleted: true, deleted_at: new Date().toISOString() })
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
      };

      toast.success(
        `${tableLabels[table]}${name ? ` "${name}"` : ""} deletado com sucesso`
      );

      // Invalidar queries relevantes
      queryClient.invalidateQueries({ queryKey: [table] });
      queryClient.invalidateQueries({ queryKey: [`${table}-detail`] });
      queryClient.invalidateQueries({ queryKey: ["all-data"] });

      onSuccess?.();
    },
    onError: (error) => {
      console.error("Erro ao deletar:", error);
      toast.error("Erro ao deletar. Tente novamente.");
    },
  });
}
