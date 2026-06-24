// Service para gerenciar Role Permissions
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  RolePermission,
  RolePermissionSummary,
  PermissionAction,
  PermissionScope,
} from "@/lib/role-permissions-types";

export class RolePermissionsService {
  /**
   * Obter todas as permissões de uma role
   */
  static async getRolePermissions(role: string): Promise<RolePermission[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("role_permissions")
        .select("*")
        .eq("role", role)
        .eq("is_active", true)
        .order("table_name", { ascending: true });

      return error ? [] : (data ?? []);
    } catch (error) {
      console.error("Error getting role permissions:", error);
      return [];
    }
  }

  /**
   * Obter permissões por tabela
   */
  static async getTablePermissions(tableName: string): Promise<RolePermission[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("role_permissions")
        .select("*")
        .eq("table_name", tableName)
        .eq("is_active", true)
        .order("role", { ascending: true });

      return error ? [] : (data ?? []);
    } catch (error) {
      console.error("Error getting table permissions:", error);
      return [];
    }
  }

  /**
   * Obter todas as permissões (resumo)
   */
  static async getAllPermissions(): Promise<RolePermissionSummary[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("role_permissions_summary")
        .select("*")
        .order("role,table_name,action", { ascending: true });

      return error ? [] : (data ?? []);
    } catch (error) {
      console.error("Error getting all permissions:", error);
      return [];
    }
  }

  /**
   * Criar nova permissão
   */
  static async createPermission(
    role: string,
    tableName: string,
    scope: PermissionScope,
    action: PermissionAction,
    allowedColumns?: string[],
    description?: string
  ): Promise<string | null> {
    try {
      const { data, error } = await supabaseAdmin.rpc(
        "create_role_permission",
        {
          _role: role,
          _table_name: tableName,
          _scope: scope,
          _action: action,
          _allowed_columns: allowedColumns || null,
          _description: description || null,
        }
      );

      if (error) {
        console.error("Error creating permission:", error);
        return null;
      }

      return data;
    } catch (error) {
      console.error("Error in createPermission:", error);
      return null;
    }
  }

  /**
   * Atualizar permissão existente
   */
  static async updatePermission(
    permissionId: string,
    updates: {
      allowedColumns?: string[] | null;
      rowCondition?: string | null;
      dataRules?: Record<string, any> | null;
      isActive?: boolean;
    }
  ): Promise<boolean> {
    try {
      const { error } = await supabaseAdmin.rpc("update_role_permission", {
        _permission_id: permissionId,
        _allowed_columns: updates.allowedColumns,
        _row_condition: updates.rowCondition,
        _data_rules: updates.dataRules,
        _is_active: updates.isActive,
      });

      if (error) {
        console.error("Error updating permission:", error);
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in updatePermission:", error);
      return false;
    }
  }

  /**
   * Deletar permissão (soft delete)
   */
  static async deletePermission(permissionId: string): Promise<boolean> {
    try {
      const { error } = await supabaseAdmin.rpc("delete_role_permission", {
        _permission_id: permissionId,
      });

      if (error) {
        console.error("Error deleting permission:", error);
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in deletePermission:", error);
      return false;
    }
  }

  /**
   * Desativar permissão (soft disable)
   */
  static async deactivatePermission(permissionId: string): Promise<boolean> {
    return this.updatePermission(permissionId, { isActive: false });
  }

  /**
   * Reativar permissão
   */
  static async reactivatePermission(permissionId: string): Promise<boolean> {
    return this.updatePermission(permissionId, { isActive: true });
  }

  /**
   * Obter access audit log
   */
  static async getAccessAuditLog(filters?: {
    userId?: string;
    tableName?: string;
    days?: number;
  }): Promise<any[]> {
    try {
      let query = supabaseAdmin
        .from("access_audit_log")
        .select("*")
        .gte(
          "accessed_at",
          new Date(
            Date.now() - (filters?.days || 30) * 24 * 60 * 60 * 1000
          ).toISOString()
        );

      if (filters?.userId)
        query = query.eq("user_id", filters.userId);
      if (filters?.tableName)
        query = query.eq("table_name", filters.tableName);

      const { data, error } = await query.order("accessed_at", {
        ascending: false,
      });

      return error ? [] : (data ?? []);
    } catch (error) {
      console.error("Error getting access audit log:", error);
      return [];
    }
  }

  /**
   * Obter user sessions
   */
  static async getUserSessions(userId: string): Promise<any[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("user_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("login_at", { ascending: false });

      return error ? [] : (data ?? []);
    } catch (error) {
      console.error("Error getting user sessions:", error);
      return [];
    }
  }

  /**
   * Gerar relatório de permissões por role
   */
  static async generatePermissionsReport(): Promise<Record<string, any>> {
    try {
      const permissions = await this.getAllPermissions();

      const report: Record<string, any> = {};
      const roles = [
        "kelly",
        "super_admin",
        "coordenador",
        "supervisor",
        "comercial",
        "financeiro",
        "juridico",
        "estagiario",
        "recepcao",
      ];

      for (const role of roles) {
        report[role] = {
          permissions: permissions.filter((p) => p.role === role),
          totalPermissions: permissions.filter((p) => p.role === role).length,
          tablesAccess: [
            ...new Set(
              permissions
                .filter((p) => p.role === role && p.action === "select")
                .map((p) => p.table_name)
            ),
          ],
          actionsCount: {
            select: permissions.filter(
              (p) => p.role === role && p.action === "select"
            ).length,
            insert: permissions.filter(
              (p) => p.role === role && p.action === "insert"
            ).length,
            update: permissions.filter(
              (p) => p.role === role && p.action === "update"
            ).length,
            delete: permissions.filter(
              (p) => p.role === role && p.action === "delete"
            ).length,
          },
        };
      }

      return report;
    } catch (error) {
      console.error("Error generating permissions report:", error);
      return {};
    }
  }

  /**
   * Exportar permissões como JSON
   */
  static async exportPermissionsAsJSON(): Promise<string> {
    try {
      const permissions = await this.getAllPermissions();
      return JSON.stringify(permissions, null, 2);
    } catch (error) {
      console.error("Error exporting permissions:", error);
      return "";
    }
  }
}
