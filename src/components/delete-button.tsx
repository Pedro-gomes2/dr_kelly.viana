import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDelete } from "@/hooks/use-delete";

interface DeleteButtonProps {
  table: "processes" | "tasks" | "clients" | "contracts" | "documents" | "events" | "leads";
  id: string;
  name?: string;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  className?: string;
  onSuccess?: () => void;
  showIcon?: boolean;
  text?: string;
}

export function DeleteButton({
  table,
  id,
  name,
  variant = "destructive",
  size = "sm",
  className = "",
  onSuccess,
  showIcon = true,
  text = "Deletar",
}: DeleteButtonProps) {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useDelete();

  const tableLabels: Record<string, string> = {
    processes: "processo",
    tasks: "tarefa",
    clients: "cliente",
    contracts: "contrato",
    documents: "documento",
    events: "evento",
    leads: "lead",
  };

  const handleDelete = () => {
    mutate(
      { table, id, name },
      {
        onSuccess: () => {
          setOpen(false);
          onSuccess?.();
        },
      }
    );
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
        disabled={isPending}
      >
        {showIcon && <Trash2 className="h-4 w-4 mr-2" />}
        {text}
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja deletar este {tableLabels[table]}
              {name ? ` "${name}"` : ""}? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isPending}>
              {isPending ? "Deletando..." : "Deletar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
