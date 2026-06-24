// Service para Governança e Permissões RBAC
import {
  supabase,
  supabaseAdmin,
} from "@/integrations/supabase/client.server";
import { AppRole, canAccessTable, getAllowedColumns } from "@/lib/governance-types";

export class GovernanceService {
  /**
   * Verificar se um usuário tem permissão para acessar uma tabela
   */
  static async checkTableAccess(
    userId: string,
    tableName: string,
    action: "select" | "insert" | "update" | "delete" = "select"
  ): Promise<boolean> {
    try {
      // Obter roles do usuário
      const { data: roles, error } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      if (error || !roles) return false;

      const roleList = roles.map((r) => r.role as AppRole);

      // Validar se pode acessar tabela
      return canAccessTable(roleList, tableName);
    } catch (error) {
      console.error("Error checking table access:", error);
      return false;
    }
  }

  /**
   * Obter todas as roles de um usuário
   */
  static async getUserRoles(userId: string): Promise<AppRole[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      if (error || !data) return [];

      return data.map((r) => r.role as AppRole);
    } catch (error) {
      console.error("Error getting user roles:", error);
      return [];
    }
  }

  /**
   * Obter colunas permitidas para um usuário em uma tabela
   */
  static async getAllowedColumnsForUser(
    userId: string,
    tableName: string
  ): Promise<string[] | null> {
    const roles = await this.getUserRoles(userId);
    return getAllowedColumns(roles, tableName);
  }

  /**
   * Registrar acesso de usuário a um recurso (para auditoria)
   */
  static async logAccess(
    userId: string,
    userEmail: string | null,
    tableName: string,
    action: "select" | "insert" | "update" | "delete",
    recordIds: string[] | null = null,
    ipAddress: string | null = null,
    userAgent: string | null = null
  ): Promise<void> {
    try {
      await supabaseAdmin.from("access_audit_log").insert({
        user_id: userId,
        user_email: userEmail,
        table_name: tableName,
        action,
        row_ids: recordIds,
        ip_address: ipAddress,
        user_agent: userAgent,
      });
    } catch (error) {
      console.error("Error logging access:", error);
      // Não falhar a operação se o log falhar
    }
  }

  /**
   * Obter histórico de acesso de um usuário
   */
  static async getUserAccessHistory(
    userId: string,
    days: number = 30
  ): Promise<any[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("access_audit_log")
        .select("*")
        .eq("user_id", userId)
        .gte(
          "accessed_at",
          new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
        )
        .order("accessed_at", { ascending: false });

      return !error && data ? data : [];
    } catch (error) {
      console.error("Error getting access history:", error);
      return [];
    }
  }

  /**
   * Obter histórico de acesso a uma tabela específica
   */
  static async getTableAccessHistory(
    tableName: string,
    days: number = 30
  ): Promise<any[]> {
    try {
      const { data, error } = await supabaseAdmin
        .from("access_audit_log")
        .select("*")
        .eq("table_name", tableName)
        .gte(
          "accessed_at",
          new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
        )
        .order("accessed_at", { ascending: false });

      return !error && data ? data : [];
    } catch (error) {
      console.error("Error getting table access history:", error);
      return [];
    }
  }

  /**
   * Atribuir role a um usuário
   */
  static async assignRoleToUser(
    userId: string,
    role: AppRole
  ): Promise<boolean> {
    try {
      const { error } = await supabaseAdmin.from("user_roles").insert({
        user_id: userId,
        role,
      });

      if (error) {
        console.error("Error assigning role:", error);
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in assignRoleToUser:", error);
      return false;
    }
  }

  /**
   * Remover role de um usuário
   */
  static async removeRoleFromUser(
    userId: string,
    role: AppRole
  ): Promise<boolean> {
    try {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .eq("role", role);

      if (error) {
        console.error("Error removing role:", error);
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in removeRoleFromUser:", error);
      return false;
    }
  }

  /**
   * Obter todos os usuários com um role específico
   */
  static async getUsersByRole(role: AppRole): Promise<Array<any>> {
    try {
      const { data, error } = await supabaseAdmin
        .from("user_roles")
        .select(
          `
          user_id,
          role,
          user:user_id (
            id,
            email,
            user_metadata
          )
        `
        )
        .eq("role", role);

      return !error && data ? data : [];
    } catch (error) {
      console.error("Error getting users by role:", error);
      return [];
    }
  }

  /**
   * Buscar usuários por email (para designar roles)
   */
  static async searchUsersByEmail(email: string): Promise<Array<any>> {
    try {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({
        filters: {
          email: {
            value: email,
            match_mode: "contains",
          },
        },
      });

      if (error) {
        console.error("Error searching users:", error);
        return [];
      }

      return data.users || [];
    } catch (error) {
      console.error("Error in searchUsersByEmail:", error);
      return [];
    }
  }

  /**
   * Validar se um user é admin
   */
  static async isAdmin(userId: string): Promise<boolean> {
    try {
      const roles = await this.getUserRoles(userId);
      return roles.includes("kelly") || roles.includes("super_admin");
    } catch (error) {
      console.error("Error checking admin status:", error);
      return false;
    }
  }

  /**
   * Gerar relatório de permissões de usuário
   */
  static async getUserPermissionsReport(userId: string): Promise<{
    userId: string;
    roles: AppRole[];
    canAccess: string[];
    cannotAccess: string[];
    restrictions: Record<string, boolean>;
  }> {
    try {
      const roles = await this.getUserRoles(userId);

      // Tabelas que pode acessar
      const allTables = [
        "clients",
        "leads",
        "processes",
        "contracts",
        "installments",
        "documents",
        "events",
        "tasks",
        "whatsapp_messages",
        "user_roles",
        "audit_log",
        "alerts",
        "insights",
      ];

      const canAccess = allTables.filter((table) =>
        canAccessTable(roles, table)
      );
      const cannotAccess = allTables.filter(
        (table) => !canAccessTable(roles, table)
      );

      // Restrições de dados
      const restrictions: Record<string, boolean> = {};
      roles.forEach((role) => {
        // Agregar restrições
      });

      return {
        userId,
        roles,
        canAccess,
        cannotAccess,
        restrictions,
      };
    } catch (error) {
      console.error("Error generating permissions report:", error);
      return {
        userId,
        roles: [],
        canAccess: [],
        cannotAccess: [],
        restrictions: {},
      };
    }
  }
}
