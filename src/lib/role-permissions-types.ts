// Tipos para Módulo de Role Permissions (FASE 2)
import { Database } from "@/integrations/supabase/types";

export type PermissionAction = Database["public"]["Enums"]["permission_action"];
export type PermissionScope = Database["public"]["Enums"]["permission_scope"];

export interface RolePermission {
  id: string;
  role: string; // AppRole
  table_name: string;
  scope: PermissionScope;
  action: PermissionAction;
  allowed_columns: string[] | null;
  row_condition: string | null;
  data_rules: Record<string, any> | null;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export interface RolePermissionSummary {
  id: string;
  role: string;
  table_name: string;
  action: PermissionAction;
  scope: PermissionScope;
  column_count: number | null;
  is_active: boolean;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface AccessAuditLog {
  id: number;
  accessed_at: string;
  user_id: string;
  user_email: string | null;
  table_name: string;
  action: PermissionAction;
  record_ids: string[] | null;
  query_params: Record<string, any> | null;
  result_count: number | null;
  ip_address: string | null;
  user_agent: string | null;
  is_sensitive_data: boolean;
}

export interface UserSession {
  id: string;
  user_id: string;
  user_email: string | null;
  session_token: string;
  ip_address: string | null;
  user_agent: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  login_at: string;
  logout_at: string | null;
  last_activity_at: string;
  is_active: boolean;
}

export const PERMISSION_SCOPE_LABELS: Record<PermissionScope, string> = {
  table: "Tabela Inteira",
  column: "Colunas Específicas",
  row: "Linhas (Soft Delete)",
  data: "Valores (Mascaramento)",
};

export const PERMISSION_ACTION_LABELS: Record<PermissionAction, string> = {
  select: "Visualizar",
  insert: "Criar",
  update: "Editar",
  delete: "Deletar",
};

export const TABLE_NAMES_LABELS: Record<string, string> = {
  clients: "Clientes",
  leads: "Leads",
  processes: "Processos",
  contracts: "Contratos",
  installments: "Parcelas",
  documents: "Documentos",
  events: "Agenda",
  tasks: "Tarefas",
  whatsapp_messages: "WhatsApp",
  user_roles: "Roles de Usuário",
  audit_log: "Log de Auditoria",
  access_audit_log: "Log de Acesso",
};

export const ROLE_LABELS: Record<string, string> = {
  kelly: "Dra. Kelly (Proprietária)",
  super_admin: "Super Admin (Sistema)",
  coordenador: "Coordenador",
  supervisor: "Supervisor",
  comercial: "Comercial",
  financeiro: "Financeiro",
  juridico: "Jurídico",
  estagiario: "Estagiário",
  recepcao: "Recepção",
};

export const ROLE_DESCRIPTIONS: Record<string, string> = {
  kelly: "Acesso total ao sistema",
  super_admin: "Acesso administrativo total (uso interno)",
  coordenador: "Supervisão de operações (sem audit)",
  supervisor: "Visão geral da equipe",
  comercial: "Gestão de leads e clientes",
  financeiro: "Gestão de contratos e parcelas",
  juridico: "Gestão de processos e documentos",
  estagiario: "Acesso limitado a tarefas",
  recepcao: "Apenas informações de contato",
};

// Helper: formatar label de scope
export function formatPermissionScope(scope: PermissionScope): string {
  return PERMISSION_SCOPE_LABELS[scope] || scope;
}

// Helper: formatar label de ação
export function formatPermissionAction(action: PermissionAction): string {
  return PERMISSION_ACTION_LABELS[action] || action;
}

// Helper: formatar label de tabela
export function formatTableName(tableName: string): string {
  return TABLE_NAMES_LABELS[tableName] || tableName;
}

// Helper: formatar label de role
export function formatRoleLabel(role: string): string {
  return ROLE_LABELS[role] || role;
}

// Helper: obter descrição de role
export function getRoleDescription(role: string): string {
  return ROLE_DESCRIPTIONS[role] || "";
}
