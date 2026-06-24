// Service para Auditoria, Rastreabilidade e Histórico
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  AuditLogEntry,
  AuditTrailEntry,
  AuditReport,
  DeletedRecordsReport,
  getDifferences,
  buildAuditDescription,
} from "@/lib/audit-types";

export class AuditService {
  /**
   * Obter histórico de auditoria de um registro específico
   */
  static async getRecordAuditHistory(
    tableName: string,
    recordId: string
  ): Promise<AuditLogEntry[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("audit_log")
        .select("*")
        .eq("table_name", tableName)
        .eq("record_id", recordId)
        .order("occurred_at", { ascending: false });

      return !error && data ? data : [];
    } catch (error) {
      console.error("Error getting record audit history:", error);
      return [];
    }
  }

  /**
   * Obter histórico de auditoria por período
   */
  static async getAuditHistoryByPeriod(
    startDate: Date,
    endDate: Date,
    filters?: {
      tableName?: string;
      action?: string;
      actorId?: string;
      actorEmail?: string;
    }
  ): Promise<AuditLogEntry[]> {
    try {
      let query = supabaseAdmin
        .from("audit_log")
        .select("*")
        .gte("occurred_at", startDate.toISOString())
        .lte("occurred_at", endDate.toISOString());

      if (filters?.tableName)
        query = query.eq("table_name", filters.tableName);
      if (filters?.action) query = query.eq("action", filters.action);
      if (filters?.actorId) query = query.eq("actor_id", filters.actorId);
      if (filters?.actorEmail)
        query = query.eq("actor_email", filters.actorEmail);

      const { data, error } = await query.order("occurred_at", {
        ascending: false,
      });

      return !error && data ? data : [];
    } catch (error) {
      console.error("Error getting audit history by period:", error);
      return [];
    }
  }

  /**
   * Obter histórico de deletions (soft delete)
   */
  static async getDeletedRecords(
    tableName: string
  ): Promise<DeletedRecordsReport | null> {
    try {
      const { data, error } = await supabaseAdmin
        .from("audit_log")
        .select("*")
        .eq("table_name", tableName)
        .eq("is_soft_delete", true)
        .order("deleted_at", { ascending: false });

      if (error || !data) return null;

      return {
        tableName,
        totalDeleted: data.length,
        deletedRecords: data.map((entry) => ({
          recordId: entry.record_id || "",
          deletedAt: entry.deleted_at || "",
          deletedBy: entry.deleted_by || "",
          deletedReason: entry.deleted_reason || null,
        })),
      };
    } catch (error) {
      console.error("Error getting deleted records:", error);
      return null;
    }
  }

  /**
   * Restaurar um registro deletado (soft delete)
   */
  static async restoreDeletedRecord(
    tableName: string,
    recordId: string
  ): Promise<boolean> {
    try {
      // Verificar permissão (apenas admin)
      const { data: userData, error: userError } =
        await supabaseAdmin.auth.getUser();
      if (userError || !userData.user) return false;

      // Chamar function SQL para restaurar
      const { error } = await supabaseAdmin.rpc("restore_soft_deleted_record", {
        _table_name: tableName,
        _record_id: recordId,
      });

      return !error;
    } catch (error) {
      console.error("Error restoring deleted record:", error);
      return false;
    }
  }

  /**
   * Gerar relatório de auditoria por período
   */
  static async generateAuditReport(
    startDate: Date,
    endDate: Date,
    filters?: {
      actorId?: string;
      tableName?: string;
    }
  ): Promise<AuditReport | null> {
    try {
      const entries = await this.getAuditHistoryByPeriod(startDate, endDate, {
        actorId: filters?.actorId,
        tableName: filters?.tableName,
      });

      if (!entries || entries.length === 0) {
        return {
          totalEvents: 0,
          period: {
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
          },
          byAction: {},
          byUser: {},
          deletedRecords: [],
        };
      }

      // Agrupar por ação
      const byAction: Record<string, any> = {};
      entries.forEach((entry) => {
        if (!byAction[entry.action]) {
          byAction[entry.action] = {
            count: 0,
            tables: {},
          };
        }
        byAction[entry.action].count += 1;

        const table = entry.table_name;
        if (!byAction[entry.action].tables[table]) {
          byAction[entry.action].tables[table] = 0;
        }
        byAction[entry.action].tables[table] += 1;
      });

      // Agrupar por usuário
      const byUser: Record<string, any> = {};
      entries.forEach((entry) => {
        const userId = entry.actor_id || "system";
        if (!byUser[userId]) {
          byUser[userId] = {
            email: entry.actor_email,
            insertCount: 0,
            updateCount: 0,
            deleteCount: 0,
          };
        }

        if (entry.action === "INSERT") byUser[userId].insertCount += 1;
        else if (entry.action === "UPDATE") byUser[userId].updateCount += 1;
        else if (entry.action === "DELETE") byUser[userId].deleteCount += 1;
      });

      // Registros deletados
      const deletedRecords = entries
        .filter((e) => e.is_soft_delete)
        .map((e) => ({
          tableName: e.table_name,
          recordId: e.record_id || "",
          deletedAt: e.deleted_at || "",
          deletedBy: e.deleted_by || "",
          deletedReason: e.deleted_reason,
        }));

      return {
        totalEvents: entries.length,
        period: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        },
        byAction,
        byUser,
        deletedRecords,
      };
    } catch (error) {
      console.error("Error generating audit report:", error);
      return null;
    }
  }

  /**
   * Obter mudanças específicas em um registro (antes/depois)
   */
  static async getRecordChanges(
    tableName: string,
    recordId: string
  ): Promise<
    Array<{
      occurrence: number;
      timestamp: string;
      action: string;
      actor: string | null;
      changes: Record<string, { from: any; to: any }>;
      description: string;
    }>
  > {
    try {
      const history = await this.getRecordAuditHistory(tableName, recordId);

      return history.map((entry, index) => ({
        occurrence: index + 1,
        timestamp: entry.occurred_at,
        action: entry.action,
        actor: entry.actor_email || "Sistema",
        changes:
          entry.action === "UPDATE"
            ? getDifferences(entry.before, entry.after)
            : {},
        description: buildAuditDescription(entry),
      }));
    } catch (error) {
      console.error("Error getting record changes:", error);
      return [];
    }
  }

  /**
   * Obter estatísticas de auditoria para dashboard
   */
  static async getAuditStats(days: number = 30): Promise<{
    totalEvents: number;
    insertions: number;
    updates: number;
    deletions: number;
    softDeletions: number;
    topTables: Array<{ table: string; count: number }>;
    topUsers: Array<{ email: string; count: number }>;
  }> {
    try {
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const entries = await this.getAuditHistoryByPeriod(startDate, new Date());

      if (!entries || entries.length === 0) {
        return {
          totalEvents: 0,
          insertions: 0,
          updates: 0,
          deletions: 0,
          softDeletions: 0,
          topTables: [],
          topUsers: [],
        };
      }

      // Contar por ação
      const insertions = entries.filter((e) => e.action === "INSERT").length;
      const updates = entries.filter((e) => e.action === "UPDATE").length;
      const deletions = entries.filter((e) => e.action === "DELETE").length;
      const softDeletions = entries.filter((e) => e.is_soft_delete).length;

      // Top tabelas
      const tableMap: Record<string, number> = {};
      entries.forEach((e) => {
        tableMap[e.table_name] = (tableMap[e.table_name] || 0) + 1;
      });
      const topTables = Object.entries(tableMap)
        .map(([table, count]) => ({ table, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Top usuários
      const userMap: Record<string, number> = {};
      entries.forEach((e) => {
        const email = e.actor_email || "Sistema";
        userMap[email] = (userMap[email] || 0) + 1;
      });
      const topUsers = Object.entries(userMap)
        .map(([email, count]) => ({ email, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      return {
        totalEvents: entries.length,
        insertions,
        updates,
        deletions,
        softDeletions,
        topTables,
        topUsers,
      };
    } catch (error) {
      console.error("Error getting audit stats:", error);
      return {
        totalEvents: 0,
        insertions: 0,
        updates: 0,
        deletions: 0,
        softDeletions: 0,
        topTables: [],
        topUsers: [],
      };
    }
  }

  /**
   * Exportar log de auditoria como CSV
   */
  static async exportAuditLog(
    startDate: Date,
    endDate: Date,
    format: "csv" | "json" = "csv"
  ): Promise<string> {
    try {
      const entries = await this.getAuditHistoryByPeriod(startDate, endDate);

      if (format === "json") {
        return JSON.stringify(entries, null, 2);
      }

      // CSV format
      const headers = [
        "Data/Hora",
        "Usuário",
        "Tabela",
        "Registro",
        "Ação",
        "Campos Alterados",
        "Motivo (Soft Delete)",
      ];

      const rows = entries.map((e) => [
        new Date(e.occurred_at).toLocaleString("pt-BR"),
        e.actor_email || "Sistema",
        e.table_name,
        e.record_id || "-",
        e.action,
        (e.changed_fields || []).join("; "),
        e.deleted_reason || "-",
      ]);

      const csv = [
        headers.map((h) => `"${h}"`).join(","),
        ...rows.map((r) => r.map((col) => `"${col || ""}"`).join(",")),
      ].join("\n");

      return csv;
    } catch (error) {
      console.error("Error exporting audit log:", error);
      return "";
    }
  }
}
