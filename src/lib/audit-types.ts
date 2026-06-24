// Tipos para Auditoria, Rastreabilidade e Histórico Permanente

export interface AuditLogEntry {
  id: number;
  occurred_at: string;
  actor_id: string | null;
  actor_email: string | null;
  table_name: string;
  record_id: string | null;
  action: "INSERT" | "UPDATE" | "DELETE";
  before: Record<string, any> | null;
  after: Record<string, any> | null;
  changed_fields: string[] | null;
  deleted_at?: string;
  deleted_by?: string;
  deleted_reason?: string;
  is_soft_delete?: boolean;
  ip_address?: string;
  user_agent?: string;
}

export interface AuditTrailEntry {
  id: number;
  occurred_at: string;
  actor_id: string;
  actor_email: string | null;
  table_name: string;
  record_id: string;
  action: "INSERT" | "UPDATE" | "DELETE" | "RESTORE";
  before_state: Record<string, any> | null;
  after_state: Record<string, any> | null;
  changed_fields: string[] | null;
  reason: string | null;
  ip_address: string | null;
  user_agent: string | null;
}

export interface SoftDeleteRecord {
  id: string;
  is_deleted: boolean;
  deleted_at: string | null;
  deleted_by: string | null;
  deleted_reason: string | null;
}

export interface AuditReport {
  totalEvents: number;
  period: {
    startDate: string;
    endDate: string;
  };
  byAction: Record<
    string,
    {
      count: number;
      tables: Record<string, number>;
    }
  >;
  byUser: Record<
    string,
    {
      email: string | null;
      insertCount: number;
      updateCount: number;
      deleteCount: number;
    }
  >;
  deletedRecords: Array<{
    tableName: string;
    recordId: string;
    deletedAt: string;
    deletedBy: string;
    deletedReason: string | null;
  }>;
}

export interface DeletedRecordsReport {
  tableName: string;
  totalDeleted: number;
  deletedRecords: Array<{
    recordId: string;
    deletedAt: string;
    deletedBy: string;
    deletedReason: string | null;
  }>;
}

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  INSERT: "Criado",
  UPDATE: "Atualizado",
  DELETE: "Deletado",
  RESTORE: "Restaurado",
};

export const TABLE_DISPLAY_NAMES: Record<string, string> = {
  clients: "Clientes",
  leads: "Leads",
  processes: "Processos",
  contracts: "Contratos",
  installments: "Parcelas",
  documents: "Documentos",
  events: "Eventos",
  tasks: "Tarefas",
  whatsapp_messages: "Mensagens WhatsApp",
  user_roles: "Roles de Usuário",
  audit_log: "Log de Auditoria",
};

// Helper: formatar ação de auditoria
export function formatAuditAction(action: string): string {
  return AUDIT_ACTION_LABELS[action] || action;
}

// Helper: formatar nome de tabela
export function formatTableName(tableName: string): string {
  return TABLE_DISPLAY_NAMES[tableName] || tableName;
}

// Helper: comparar before/after e extrair diferenças
export function getDifferences(
  before: Record<string, any> | null,
  after: Record<string, any> | null
): Record<string, { from: any; to: any }> {
  if (!before || !after) return {};

  const differences: Record<string, { from: any; to: any }> = {};

  // Campos que mudaram
  for (const key in after) {
    if (before[key] !== after[key]) {
      differences[key] = {
        from: before[key],
        to: after[key],
      };
    }
  }

  return differences;
}

// Helper: gerar descrição legível de mudança
export function describeChange(
  field: string,
  change: { from: any; to: any }
): string {
  if (change.from === null && change.to !== null) {
    return `${field} criado com valor "${change.to}"`;
  }
  if (change.from !== null && change.to === null) {
    return `${field} removido (era "${change.from}")`;
  }
  return `${field} alterado de "${change.from}" para "${change.to}"`;
}

// Helper: montar descrição completa de auditoria
export function buildAuditDescription(entry: AuditLogEntry): string {
  const actor = entry.actor_email || "Sistema";
  const table = formatTableName(entry.table_name);
  const action = formatAuditAction(entry.action);

  let description = `${actor} ${action.toLowerCase()} registro em ${table}`;

  if (entry.is_soft_delete && entry.deleted_reason) {
    description += ` - Motivo: ${entry.deleted_reason}`;
  }

  if (entry.changed_fields && entry.changed_fields.length > 0) {
    description += ` (campos: ${entry.changed_fields.join(", ")})`;
  }

  return description;
}
