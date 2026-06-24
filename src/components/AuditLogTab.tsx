import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Calendar,
  Database,
  Edit3,
  Plus,
  Search,
  Trash2,
  User,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dashboards";

interface AuditLogEntry {
  id: string;
  occurred_at: string;
  actor_id: string;
  actor_email: string;
  table_name: string;
  record_id: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  before?: Record<string, any>;
  after?: Record<string, any>;
  changed_fields?: string[];
  is_soft_delete?: boolean;
}

export function AuditLogTab() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTable, setFilterTable] = useState("");
  const [filterAction, setFilterAction] = useState("");

  const { data: auditLogs = [], isLoading } = useQuery({
    queryKey: ["audit-log", searchQuery, filterTable, filterAction],
    queryFn: async () => {
      let query = supabase
        .from("audit_log")
        .select("*")
        .order("occurred_at", { ascending: false })
        .limit(500);

      if (filterTable) {
        query = query.eq("table_name", filterTable);
      }

      if (filterAction) {
        query = query.eq("action", filterAction);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Audit log error:", error);
        return [];
      }

      // Client-side filtering by email or record_id
      if (searchQuery) {
        return (data || []).filter(
          (log) =>
            log.actor_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            log.record_id?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }

      return data || [];
    },
  });

  const actionIcons: Record<string, React.ReactNode> = {
    INSERT: <Plus className="h-4 w-4 text-green-500" />,
    UPDATE: <Edit3 className="h-4 w-4 text-blue-500" />,
    DELETE: <Trash2 className="h-4 w-4 text-red-500" />,
  };

  const actionLabels: Record<string, string> = {
    INSERT: "Criado",
    UPDATE: "Modificado",
    DELETE: "Deletado",
  };

  const uniqueTables = Array.from(
    new Set(auditLogs.map((log) => log.table_name))
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Log de Auditoria</CardTitle>
          <CardDescription>
            Rastreamento completo de todas as alterações no sistema (criações, modificações, deleções)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filtros */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Buscar por usuário ou registro</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Email ou ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Tabela</label>
              <select
                value={filterTable}
                onChange={(e) => setFilterTable(e.target.value)}
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
              >
                <option value="">Todas</option>
                {uniqueTables.map((table) => (
                  <option key={table} value={table}>
                    {table}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Ação</label>
              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
              >
                <option value="">Todas</option>
                <option value="INSERT">Criado</option>
                <option value="UPDATE">Modificado</option>
                <option value="DELETE">Deletado</option>
              </select>
            </div>
          </div>

          {/* Tabela */}
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Carregando auditoria...
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum registro encontrado
            </div>
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data / Hora</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Tabela</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Registro ID</TableHead>
                    <TableHead>Campos Alterados</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogs.map((log) => (
                    <TableRow key={log.id} className="text-sm">
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {formatDate(log.occurred_at)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span className="text-xs">{log.actor_email || "Sistema"}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Database className="h-3 w-3 text-muted-foreground" />
                          <code className="text-xs bg-muted px-2 py-1 rounded">
                            {log.table_name}
                          </code>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {actionIcons[log.action]}
                          <Badge
                            variant={
                              log.action === "INSERT"
                                ? "default"
                                : log.action === "UPDATE"
                                  ? "secondary"
                                  : "destructive"
                            }
                            className="text-xs"
                          >
                            {actionLabels[log.action]}
                          </Badge>
                          {log.is_soft_delete && (
                            <Badge variant="outline" className="text-xs">
                              Soft Delete
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {log.record_id.substring(0, 8)}...
                        </code>
                      </TableCell>
                      <TableCell>
                        {log.action === "UPDATE" && log.changed_fields && (
                          <div className="text-xs max-w-xs truncate">
                            {log.changed_fields.join(", ")}
                          </div>
                        )}
                        {log.action === "INSERT" && (
                          <span className="text-xs text-green-600">Registro criado</span>
                        )}
                        {log.action === "DELETE" && (
                          <span className="text-xs text-red-600">
                            {log.is_soft_delete ? "Deletado (soft)" : "Deletado"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-sm">ℹ️ Sobre o Log de Auditoria</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-blue-900">
          <p>
            <strong>Criado:</strong> Quando um novo registro é inserido no sistema
          </p>
          <p>
            <strong>Modificado:</strong> Quando campos são atualizados (mostra quais campos mudaram)
          </p>
          <p>
            <strong>Deletado:</strong> Quando um registro é removido (soft delete preserva dados)
          </p>
          <p>
            <strong>Usuário:</strong> Email do colaborador que fez a alteração
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
