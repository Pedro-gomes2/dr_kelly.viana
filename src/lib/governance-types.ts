// Tipos para o sistema de Governança e Permissões
import { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];

export interface RoleConfig {
  id: string;
  role: AppRole;
  displayName: string;
  description: string;
  canSeeTables: string[];
  cannotSeeTables: string[];
  columnRestrictions: Record<string, string[]>;
  dataRestrictions: Record<string, boolean>;
}

// Definição de visibilidade por role
export const ROLE_VISIBILITY: Record<AppRole, RoleConfig> = {
  kelly: {
    id: "kelly",
    role: "kelly",
    displayName: "Dra. Kelly (Proprietária)",
    description: "Acesso total ao sistema",
    canSeeTables: [
      "clients",
      "leads",
      "processes",
      "contracts",
      "installments",
      "documents",
      "events",
      "tasks",
      "user_roles",
      "audit_log",
      "whatsapp_messages",
      "alerts",
      "insights",
    ],
    cannotSeeTables: [],
    columnRestrictions: {},
    dataRestrictions: {},
  },

  comercial: {
    id: "comercial",
    role: "comercial",
    displayName: "Comercial",
    description: "Acesso a leads, clientes, propostas (sem dados financeiros sensíveis)",
    canSeeTables: ["clients", "leads", "contracts"],
    cannotSeeTables: ["audit_log", "financial_audit_trail"],
    columnRestrictions: {
      contracts: [
        "id",
        "client_id",
        "title",
        "status",
        "created_at",
        "starts_at",
        "billing_type",
      ],
      installments: [],
    },
    dataRestrictions: {
      maskFinancial: true,
      hideValues: true,
      hideInstallments: true,
    },
  },

  financeiro: {
    id: "financeiro",
    role: "financeiro",
    displayName: "Financeiro",
    description: "Acesso a contratos, parcelas, recebimentos (sem dados jurídicos)",
    canSeeTables: ["contracts", "installments", "clients", "leads", "whatsapp_messages"],
    cannotSeeTables: ["processes", "events", "documents"],
    columnRestrictions: {
      processes: ["id", "client_id", "status", "created_at"],
      documents: [],
    },
    dataRestrictions: {
      maskLegal: true,
      hideProcessDetails: true,
      hideSentences: true,
    },
  },

  juridico: {
    id: "juridico",
    role: "juridico",
    displayName: "Jurídico",
    description: "Acesso a processos, documentos, prazos (sem dados financeiros internos)",
    canSeeTables: [
      "processes",
      "events",
      "documents",
      "contracts",
      "clients",
      "tasks",
      "whatsapp_messages",
    ],
    cannotSeeTables: ["installments", "financial_audit_trail"],
    columnRestrictions: {
      contracts: ["id", "client_id", "title", "status", "starts_at", "ends_at"],
      leads: ["id", "client_id", "stage", "contact_name"],
    },
    dataRestrictions: {
      hideFinancialDetails: true,
      hideFees: true,
      hideInstallmentValues: true,
    },
  },

  coordenador: {
    id: "coordenador",
    role: "coordenador",
    displayName: "Coordenador",
    description: "Supervisão de operações (sem acesso a audit log)",
    canSeeTables: [
      "clients",
      "leads",
      "processes",
      "contracts",
      "installments",
      "documents",
      "events",
      "tasks",
      "whatsapp_messages",
    ],
    cannotSeeTables: ["user_roles", "audit_log"],
    columnRestrictions: {},
    dataRestrictions: {},
  },

  supervisor: {
    id: "supervisor",
    role: "supervisor",
    displayName: "Supervisor",
    description: "Visão geral de equipe (sem dados sensíveis)",
    canSeeTables: [
      "clients",
      "leads",
      "processes",
      "contracts",
      "documents",
      "events",
      "tasks",
    ],
    cannotSeeTables: ["user_roles", "audit_log", "installments"],
    columnRestrictions: {
      installments: [],
    },
    dataRestrictions: {
      hideInstallmentValues: true,
    },
  },

  estagiario: {
    id: "estagiario",
    role: "estagiario",
    displayName: "Estagiário",
    description: "Acesso limitado (apenas clientes e tarefas atribuídas)",
    canSeeTables: ["clients", "tasks", "events"],
    cannotSeeTables: [
      "processes",
      "contracts",
      "installments",
      "documents",
      "audit_log",
    ],
    columnRestrictions: {
      clients: ["id", "full_name", "phone", "email", "city"],
    },
    dataRestrictions: {
      maskCPF: true,
      maskDocument: true,
      maskEmail: true,
      hidePhonePartial: true,
    },
  },

  recepcao: {
    id: "recepcao",
    role: "recepcao",
    displayName: "Recepção",
    description: "Acesso limitado a informações de contato",
    canSeeTables: ["clients", "events", "whatsapp_messages"],
    cannotSeeTables: [
      "processes",
      "contracts",
      "installments",
      "documents",
      "audit_log",
      "leads",
    ],
    columnRestrictions: {
      clients: ["id", "full_name", "phone", "email", "whatsapp", "city"],
    },
    dataRestrictions: {
      maskCPF: true,
      maskEmail: true,
    },
  },

  super_admin: {
    id: "super_admin",
    role: "super_admin",
    displayName: "Super Admin (Sistema)",
    description: "Acesso total (uso administrativo apenas)",
    canSeeTables: [
      "clients",
      "leads",
      "processes",
      "contracts",
      "installments",
      "documents",
      "events",
      "tasks",
      "user_roles",
      "audit_log",
      "whatsapp_messages",
      "alerts",
      "insights",
    ],
    cannotSeeTables: [],
    columnRestrictions: {},
    dataRestrictions: {},
  },
};

// Helper: verificar se um usuário pode acessar uma tabela
export function canAccessTable(roles: AppRole[], tableName: string): boolean {
  if (!roles || roles.length === 0) return false;

  return roles.some((role) => {
    const config = ROLE_VISIBILITY[role];
    return config && config.canSeeTables.includes(tableName);
  });
}

// Helper: obter colunas permitidas para uma tabela
export function getAllowedColumns(
  roles: AppRole[],
  tableName: string
): string[] | null {
  if (!roles || roles.length === 0) return null;

  for (const role of roles) {
    const config = ROLE_VISIBILITY[role];
    const restrictions = config?.columnRestrictions[tableName];
    if (restrictions && restrictions.length > 0) {
      return restrictions;
    }
  }

  return null;
}

// Helper: obter restrições de dados (mascaramento, etc)
export function getDataRestrictions(roles: AppRole[]): Record<string, boolean> {
  if (!roles || roles.length === 0) return {};

  const restrictions: Record<string, boolean> = {};

  for (const role of roles) {
    const config = ROLE_VISIBILITY[role];
    if (config) {
      Object.assign(restrictions, config.dataRestrictions);
    }
  }

  return restrictions;
}

// Helper: verificar se tem restrição específica
export function hasRestriction(roles: AppRole[], restriction: string): boolean {
  const restrictions = getDataRestrictions(roles);
  return restrictions[restriction] === true;
}
