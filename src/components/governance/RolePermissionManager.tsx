// Componente para gerenciar Role Permissions com Edit/Delete/Create
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RolePermission,
  PermissionScope,
  PermissionAction,
  formatPermissionScope,
  formatPermissionAction,
  formatTableName,
  formatRoleLabel,
} from "@/lib/role-permissions-types";
import { RolePermissionsService } from "@/lib/services/role-permissions.service";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Edit2, Trash2, Plus, AlertCircle, CheckCircle } from "lucide-react";

const SCOPES: PermissionScope[] = ["table", "column", "row", "data"];
const ACTIONS: PermissionAction[] = ["select", "insert", "update", "delete"];
const TABLES = [
  "clients",
  "leads",
  "processes",
  "contracts",
  "installments",
  "documents",
  "events",
  "tasks",
  "whatsapp_messages",
];
const ROLES = [
  "kelly",
  "comercial",
  "financeiro",
  "juridico",
  "coordenador",
  "supervisor",
  "estagiario",
  "recepcao",
];

interface PermissionRowProps {
  permission: RolePermission;
  onEdit: (permission: RolePermission) => void;
  onDelete: (permission: RolePermission) => void;
}

function PermissionRow({ permission, onEdit, onDelete }: PermissionRowProps) {
  return (
    <tr className="border-b hover:bg-slate-50">
      <td className="px-4 py-3">
        <Badge variant="outline">{formatRoleLabel(permission.role)}</Badge>
      </td>
      <td className="px-4 py-3">{formatTableName(permission.table_name)}</td>
      <td className="px-4 py-3">
        <Badge variant="secondary">
          {formatPermissionAction(permission.action as PermissionAction)}
        </Badge>
      </td>
      <td className="px-4 py-3">
        <Badge variant="outline">
          {formatPermissionScope(permission.scope as PermissionScope)}
        </Badge>
      </td>
      <td className="px-4 py-3 text-sm text-slate-600">
        {permission.description || "-"}
      </td>
      <td className="px-4 py-3 text-right space-x-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onEdit(permission)}
          className="inline-flex items-center gap-1"
        >
          <Edit2 className="w-4 h-4" />
          Editar
        </Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => onDelete(permission)}
          className="inline-flex items-center gap-1"
        >
          <Trash2 className="w-4 h-4" />
          Deletar
        </Button>
      </td>
    </tr>
  );
}

interface EditPermissionDialogProps {
  permission: RolePermission | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updates: any) => Promise<void>;
}

function EditPermissionDialog({
  permission,
  isOpen,
  onClose,
  onSave,
}: EditPermissionDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [columns, setColumns] = useState<string>(
    permission?.allowed_columns?.join(", ") || ""
  );
  const [rowCondition, setRowCondition] = useState(
    permission?.row_condition || ""
  );
  const [description, setDescription] = useState(permission?.description || "");

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const updates = {
        allowedColumns:
          columns.trim() === "" ? null : columns.split(",").map((c) => c.trim()),
        rowCondition: rowCondition.trim() === "" ? null : rowCondition,
      };
      await onSave(updates);
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Editar Permissão</DialogTitle>
          <DialogDescription>
            Modifique os detalhes desta permissão. Apenas admins podem fazer
            alterações.
          </DialogDescription>
        </DialogHeader>

        {permission && (
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Role</label>
                <div className="mt-1 p-2 bg-slate-100 rounded">
                  {formatRoleLabel(permission.role)}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Tabela</label>
                <div className="mt-1 p-2 bg-slate-100 rounded">
                  {formatTableName(permission.table_name)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Ação</label>
                <div className="mt-1 p-2 bg-slate-100 rounded">
                  {formatPermissionAction(permission.action as PermissionAction)}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Escopo</label>
                <div className="mt-1 p-2 bg-slate-100 rounded">
                  {formatPermissionScope(permission.scope as PermissionScope)}
                </div>
              </div>
            </div>

            {permission.scope === "column" && (
              <div>
                <label className="text-sm font-medium">
                  Colunas Permitidas
                </label>
                <Input
                  placeholder="nome, email, telefone (separadas por vírgula)"
                  value={columns}
                  onChange={(e) => setColumns(e.target.value)}
                  className="mt-1"
                />
              </div>
            )}

            {permission.scope === "row" && (
              <div>
                <label className="text-sm font-medium">Condição SQL</label>
                <Input
                  placeholder="Ex: status != 'arquivado'"
                  value={rowCondition}
                  onChange={(e) => setRowCondition(e.target.value)}
                  className="mt-1"
                />
              </div>
            )}

            <div>
              <label className="text-sm font-medium">Descrição</label>
              <Input
                placeholder="Descrição da permissão"
                value={description}
                disabled
                className="mt-1 bg-slate-50"
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded p-3 text-sm">
              <div className="flex gap-2">
                <AlertCircle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-blue-700">
                  Alterações em permissões afetam imediatamente todas as
                  requisições dos usuários.
                </p>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface DeleteConfirmDialogProps {
  permission: RolePermission | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

function DeleteConfirmDialog({
  permission,
  isOpen,
  onClose,
  onConfirm,
}: DeleteConfirmDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    setIsLoading(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Deletar Permissão</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja deletar esta permissão?
          </AlertDialogDescription>
        </AlertDialogHeader>

        {permission && (
          <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
            <p className="text-sm text-yellow-800">
              <strong>{formatRoleLabel(permission.role)}</strong> perderá acesso
              de <strong>{formatPermissionAction(permission.action as PermissionAction)}</strong> em{" "}
              <strong>{formatTableName(permission.table_name)}</strong>.
            </p>
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isLoading}
            className="bg-red-600 hover:bg-red-700"
          >
            {isLoading ? "Deletando..." : "Deletar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface CreatePermissionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: any) => Promise<void>;
}

function CreatePermissionDialog({
  isOpen,
  onClose,
  onCreate,
}: CreatePermissionDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    role: "",
    table_name: "",
    action: "select" as PermissionAction,
    scope: "table" as PermissionScope,
    allowed_columns: "",
    row_condition: "",
  });

  const handleCreate = async () => {
    setIsLoading(true);
    try {
      if (!form.role || !form.table_name) {
        toast.error("Role e Tabela são obrigatórias");
        return;
      }

      const data: any = {
        role: form.role,
        table_name: form.table_name,
        action: form.action,
        scope: form.scope,
      };

      if (form.scope === "column" && form.allowed_columns.trim()) {
        data.allowed_columns = form.allowed_columns
          .split(",")
          .map((c) => c.trim());
      }

      if (form.scope === "row" && form.row_condition.trim()) {
        data.row_condition = form.row_condition;
      }

      await onCreate(data);
      setForm({
        role: "",
        table_name: "",
        action: "select",
        scope: "table",
        allowed_columns: "",
        row_condition: "",
      });
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Criar Nova Permissão</DialogTitle>
          <DialogDescription>
            Adicione uma nova permissão para um usuário/role
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Role *</label>
              <Select value={form.role} onValueChange={(v) => setForm((p) => ({ ...p, role: v }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {formatRoleLabel(role)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Tabela *</label>
              <Select value={form.table_name} onValueChange={(v) => setForm((p) => ({ ...p, table_name: v }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {TABLES.map((table) => (
                    <SelectItem key={table} value={table}>
                      {formatTableName(table)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Ação</label>
              <Select value={form.action} onValueChange={(v) => setForm((p) => ({ ...p, action: v as PermissionAction }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTIONS.map((action) => (
                    <SelectItem key={action} value={action}>
                      {formatPermissionAction(action)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Escopo</label>
              <Select value={form.scope} onValueChange={(v) => setForm((p) => ({ ...p, scope: v as PermissionScope }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SCOPES.map((scope) => (
                    <SelectItem key={scope} value={scope}>
                      {formatPermissionScope(scope)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {form.scope === "column" && (
            <div>
              <label className="text-sm font-medium">Colunas Permitidas</label>
              <Input
                placeholder="nome, email, telefone (separadas por vírgula)"
                value={form.allowed_columns}
                onChange={(e) => setForm((p) => ({ ...p, allowed_columns: e.target.value }))}
                className="mt-1"
              />
            </div>
          )}

          {form.scope === "row" && (
            <div>
              <label className="text-sm font-medium">Condição SQL</label>
              <Input
                placeholder="Ex: status != 'arquivado'"
                value={form.row_condition}
                onChange={(e) => setForm((p) => ({ ...p, row_condition: e.target.value }))}
                className="mt-1"
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleCreate} disabled={isLoading}>
            {isLoading ? "Criando..." : "Criar Permissão"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface RolePermissionManagerProps {
  roleFilter?: string;
  tableFilter?: string;
}

export function RolePermissionManager({
  roleFilter,
  tableFilter,
}: RolePermissionManagerProps) {
  const queryClient = useQueryClient();
  const [selectedPermission, setSelectedPermission] =
    useState<RolePermission | null>(null);
  const [deletePermission, setDeletePermission] = useState<RolePermission | null>(
    null
  );
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [filterRole, setFilterRole] = useState(roleFilter || "");
  const [filterTable, setFilterTable] = useState(tableFilter || "");

  // Query para obter permissões
  const { data: permissions = [], isLoading } = useQuery({
    queryKey: ["role-permissions", filterRole, filterTable],
    queryFn: async () => {
      const all = await RolePermissionsService.getAllPermissions();
      return all.filter((p) => {
        if (filterRole && p.role !== filterRole) return false;
        if (filterTable && p.table_name !== filterTable) return false;
        return true;
      });
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
  });

  // Mutation para atualizar permissão
  const updateMutation = useMutation({
    mutationFn: async (updates: any) => {
      if (!selectedPermission) throw new Error("No permission selected");
      return RolePermissionsService.updatePermission(
        selectedPermission.id,
        updates
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["role-permissions"] });
    },
  });

  // Mutation para deletar permissão
  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!deletePermission) throw new Error("No permission selected");
      return RolePermissionsService.deletePermission(deletePermission.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["role-permissions"] });
    },
  });

  // Mutation para criar permissão
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return RolePermissionsService.createPermission(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["role-permissions"] });
      toast.success("Permissão criada com sucesso");
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao criar permissão");
    },
  });

  const handleEdit = (permission: RolePermission) => {
    setSelectedPermission(permission);
    setIsEditOpen(true);
  };

  const handleDelete = (permission: RolePermission) => {
    setDeletePermission(permission);
    setIsDeleteOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Botão Criar Permissão */}
      <div className="flex justify-end">
        <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Nova Permissão
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div>
          <label className="text-sm font-medium">Filtrar por Role</label>
          <Select value={filterRole} onValueChange={setFilterRole}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Todas as roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Todas as roles</SelectItem>
              {ROLES.map((role) => (
                <SelectItem key={role} value={role}>
                  {formatRoleLabel(role)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium">Filtrar por Tabela</label>
          <Select value={filterTable} onValueChange={setFilterTable}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Todas as tabelas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Todas as tabelas</SelectItem>
              {TABLES.map((table) => (
                <SelectItem key={table} value={table}>
                  {formatTableName(table)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Permissions Table */}
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-100 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold">Role</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">
                Tabela
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Ação</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">
                Escopo
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold">
                Descrição
              </th>
              <th className="px-4 py-3 text-right text-sm font-semibold">
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center">
                  Carregando permissões...
                </td>
              </tr>
            ) : permissions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Nenhuma permissão encontrada
                </td>
              </tr>
            ) : (
              permissions.map((perm) => (
                <PermissionRow
                  key={perm.id}
                  permission={perm as RolePermission}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modals */}
      <CreatePermissionDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={createMutation.mutateAsync}
      />

      <EditPermissionDialog
        permission={selectedPermission}
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedPermission(null);
        }}
        onSave={updateMutation.mutateAsync}
      />

      <DeleteConfirmDialog
        permission={deletePermission}
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setDeletePermission(null);
        }}
        onConfirm={deleteMutation.mutateAsync}
      />
    </div>
  );
}
