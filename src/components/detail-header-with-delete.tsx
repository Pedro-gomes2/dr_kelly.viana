import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/delete-button";

interface DetailHeaderProps {
  title: string;
  subtitle?: string;
  table: "processes" | "tasks" | "clients" | "contracts" | "documents";
  id: string;
  onBack?: () => void;
  onDelete?: () => void;
  showDelete?: boolean;
}

export function DetailHeader({
  title,
  subtitle,
  table,
  id,
  onBack,
  onDelete,
  showDelete = true,
}: DetailHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div className="flex-1">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="p-0 h-auto"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <h2 className="text-2xl font-bold">{title}</h2>
        </div>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>

      {showDelete && (
        <DeleteButton
          table={table}
          id={id}
          name={title}
          onSuccess={onDelete}
          size="sm"
        />
      )}
    </div>
  );
}

/**
 * EXEMPLOS DE USO:
 *
 * // Em ProcessDetailPanel
 * <DetailHeader
 *   title={`Processo ${process.process_number}`}
 *   subtitle={`Status: ${process.status}`}
 *   table="processes"
 *   id={process.id}
 *   onBack={() => navigate("/processos")}
 *   onDelete={() => navigate("/processos")}
 * />
 *
 * // Em TaskDetailPanel
 * <DetailHeader
 *   title={task.title}
 *   subtitle={`Vencimento: ${format(new Date(task.due_at), "dd/MM/yyyy")}`}
 *   table="tasks"
 *   id={task.id}
 *   onBack={() => navigate("/tarefas")}
 *   onDelete={() => navigate("/tarefas")}
 * />
 *
 * // Em ClientDetailPanel
 * <DetailHeader
 *   title={client.name}
 *   subtitle={`CNPJ: ${client.cnpj}`}
 *   table="clients"
 *   id={client.id}
 *   onBack={() => navigate("/clientes")}
 *   onDelete={() => navigate("/clientes")}
 * />
 *
 * // Em ContractDetailPanel
 * <DetailHeader
 *   title={`Contrato ${contract.number}`}
 *   subtitle={`Valor: R$ ${contract.value.toLocaleString("pt-BR")}`}
 *   table="contracts"
 *   id={contract.id}
 *   onBack={() => navigate("/contratos")}
 *   onDelete={() => navigate("/contratos")}
 * />
 *
 * // Em DocumentViewer
 * <DetailHeader
 *   title={document.file_name}
 *   subtitle={`Tipo: ${document.document_type}`}
 *   table="documents"
 *   id={document.id}
 *   onBack={() => navigate("/documentos")}
 *   onDelete={() => navigate("/documentos")}
 * />
 */
