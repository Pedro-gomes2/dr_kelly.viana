export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      alerts: {
        Row: {
          client_id: string | null
          created_at: string
          id: string
          is_read: boolean
          kind: Database["public"]["Enums"]["alert_kind"]
          message: string | null
          process_id: string | null
          read_at: string | null
          severity: Database["public"]["Enums"]["alert_severity"]
          target_user_id: string | null
          task_id: string | null
          title: string
        }
        Insert: {
          client_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind: Database["public"]["Enums"]["alert_kind"]
          message?: string | null
          process_id?: string | null
          read_at?: string | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          target_user_id?: string | null
          task_id?: string | null
          title: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: Database["public"]["Enums"]["alert_kind"]
          message?: string | null
          process_id?: string | null
          read_at?: string | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          target_user_id?: string | null
          task_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          after: Json | null
          before: Json | null
          changed_fields: string[] | null
          id: number
          occurred_at: string
          record_id: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          changed_fields?: string[] | null
          id?: number
          occurred_at?: string
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          changed_fields?: string[] | null
          id?: number
          occurred_at?: string
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      client_notes: {
        Row: {
          author_id: string | null
          client_id: string
          content: string
          created_at: string
          id: string
        }
        Insert: {
          author_id?: string | null
          client_id: string
          content: string
          created_at?: string
          id?: string
        }
        Update: {
          author_id?: string | null
          client_id?: string
          content?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          birth_date: string | null
          city: string | null
          cpf: string | null
          created_at: string
          created_by: string | null
          deleted_reason: string | null
          email: string | null
          full_name: string
          id: string
          is_deleted: boolean
          notes: string | null
          phone: string | null
          rg: string | null
          state: string | null
          updated_at: string
          whatsapp: string | null
          zip_code: string | null
        }
        Insert: {
          address?: string | null
          birth_date?: string | null
          city?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          deleted_reason?: string | null
          email?: string | null
          full_name: string
          id?: string
          is_deleted?: boolean
          notes?: string | null
          phone?: string | null
          rg?: string | null
          state?: string | null
          updated_at?: string
          whatsapp?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          birth_date?: string | null
          city?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          deleted_reason?: string | null
          email?: string | null
          full_name?: string
          id?: string
          is_deleted?: boolean
          notes?: string | null
          phone?: string | null
          rg?: string | null
          state?: string | null
          updated_at?: string
          whatsapp?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      contracts: {
        Row: {
          billing_type: Database["public"]["Enums"]["billing_type"]
          client_id: string
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string | null
          entry_value: number | null
          id: string
          installments_count: number | null
          is_deleted: boolean
          notes: string | null
          responsible_id: string | null
          signed_at: string | null
          starts_at: string | null
          status: Database["public"]["Enums"]["contract_status"]
          success_fee_pct: number | null
          title: string
          total_value: number
          updated_at: string
        }
        Insert: {
          billing_type?: Database["public"]["Enums"]["billing_type"]
          client_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          entry_value?: number | null
          id?: string
          installments_count?: number | null
          is_deleted?: boolean
          notes?: string | null
          responsible_id?: string | null
          signed_at?: string | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["contract_status"]
          success_fee_pct?: number | null
          title: string
          total_value?: number
          updated_at?: string
        }
        Update: {
          billing_type?: Database["public"]["Enums"]["billing_type"]
          client_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          entry_value?: number | null
          id?: string
          installments_count?: number | null
          is_deleted?: boolean
          notes?: string | null
          responsible_id?: string | null
          signed_at?: string | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["contract_status"]
          success_fee_pct?: number | null
          title?: string
          total_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          category: Database["public"]["Enums"]["document_category"]
          client_id: string | null
          contract_id: string | null
          created_at: string
          description: string | null
          id: string
          is_deleted: boolean
          mime_type: string | null
          process_id: string | null
          size_bytes: number | null
          storage_path: string
          tags: string[] | null
          title: string
          updated_at: string
          uploaded_by: string | null
        }
        Insert: {
          category?: Database["public"]["Enums"]["document_category"]
          client_id?: string | null
          contract_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_deleted?: boolean
          mime_type?: string | null
          process_id?: string | null
          size_bytes?: number | null
          storage_path: string
          tags?: string[] | null
          title: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["document_category"]
          client_id?: string | null
          contract_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_deleted?: boolean
          mime_type?: string | null
          process_id?: string | null
          size_bytes?: number | null
          storage_path?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "processes"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          all_day: boolean
          client_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string
          id: string
          is_deleted: boolean
          location: string | null
          owner_id: string | null
          priority: Database["public"]["Enums"]["task_priority"]
          process_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["event_status"]
          title: string
          type: Database["public"]["Enums"]["event_type"]
          updated_at: string
        }
        Insert: {
          all_day?: boolean
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at: string
          id?: string
          is_deleted?: boolean
          location?: string | null
          owner_id?: string | null
          priority?: Database["public"]["Enums"]["task_priority"]
          process_id?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["event_status"]
          title: string
          type?: Database["public"]["Enums"]["event_type"]
          updated_at?: string
        }
        Update: {
          all_day?: boolean
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string
          id?: string
          is_deleted?: boolean
          location?: string | null
          owner_id?: string | null
          priority?: Database["public"]["Enums"]["task_priority"]
          process_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["event_status"]
          title?: string
          type?: Database["public"]["Enums"]["event_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "processes"
            referencedColumns: ["id"]
          },
        ]
      }
      insights: {
        Row: {
          content: string
          created_at: string
          generated_by: string | null
          id: string
          kind: Database["public"]["Enums"]["insight_kind"]
          metrics: Json | null
          severity: Database["public"]["Enums"]["alert_severity"]
          title: string
        }
        Insert: {
          content: string
          created_at?: string
          generated_by?: string | null
          id?: string
          kind: Database["public"]["Enums"]["insight_kind"]
          metrics?: Json | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          generated_by?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["insight_kind"]
          metrics?: Json | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          title?: string
        }
        Relationships: []
      }
      installments: {
        Row: {
          amount: number
          client_id: string
          contract_id: string
          created_at: string
          due_date: string
          id: string
          notes: string | null
          number: number
          paid_at: string | null
          payment_method: string | null
          status: Database["public"]["Enums"]["installment_status"]
          updated_at: string
        }
        Insert: {
          amount: number
          client_id: string
          contract_id: string
          created_at?: string
          due_date: string
          id?: string
          notes?: string | null
          number?: number
          paid_at?: string | null
          payment_method?: string | null
          status?: Database["public"]["Enums"]["installment_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          client_id?: string
          contract_id?: string
          created_at?: string
          due_date?: string
          id?: string
          notes?: string | null
          number?: number
          paid_at?: string | null
          payment_method?: string | null
          status?: Database["public"]["Enums"]["installment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "installments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          assigned_to: string | null
          case_type: string | null
          client_id: string | null
          contact_email: string | null
          contact_name: string
          contact_phone: string | null
          created_at: string
          created_by: string | null
          deleted_reason: string | null
          estimated_value: number | null
          id: string
          is_deleted: boolean
          loss_reason: string | null
          notes: string | null
          origin: string | null
          position: number
          priority: Database["public"]["Enums"]["lead_priority"]
          stage: Database["public"]["Enums"]["lead_stage"]
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          case_type?: string | null
          client_id?: string | null
          contact_email?: string | null
          contact_name: string
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          deleted_reason?: string | null
          estimated_value?: number | null
          id?: string
          is_deleted?: boolean
          loss_reason?: string | null
          notes?: string | null
          origin?: string | null
          position?: number
          priority?: Database["public"]["Enums"]["lead_priority"]
          stage?: Database["public"]["Enums"]["lead_stage"]
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          case_type?: string | null
          client_id?: string | null
          contact_email?: string | null
          contact_name?: string
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          deleted_reason?: string | null
          estimated_value?: number | null
          id?: string
          is_deleted?: boolean
          loss_reason?: string | null
          notes?: string | null
          origin?: string | null
          position?: number
          priority?: Database["public"]["Enums"]["lead_priority"]
          stage?: Database["public"]["Enums"]["lead_stage"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      processes: {
        Row: {
          adverse_party: string | null
          area: string | null
          case_value: number | null
          client_id: string | null
          cnj_number: string | null
          court: string | null
          created_at: string
          created_by: string | null
          distribution_date: string | null
          id: string
          internal_number: string | null
          is_deleted: boolean
          jurisdiction: string | null
          notes: string | null
          responsible_id: string | null
          status: Database["public"]["Enums"]["process_status"]
          updated_at: string
        }
        Insert: {
          adverse_party?: string | null
          area?: string | null
          case_value?: number | null
          client_id?: string | null
          cnj_number?: string | null
          court?: string | null
          created_at?: string
          created_by?: string | null
          distribution_date?: string | null
          id?: string
          internal_number?: string | null
          is_deleted?: boolean
          jurisdiction?: string | null
          notes?: string | null
          responsible_id?: string | null
          status?: Database["public"]["Enums"]["process_status"]
          updated_at?: string
        }
        Update: {
          adverse_party?: string | null
          area?: string | null
          case_value?: number | null
          client_id?: string | null
          cnj_number?: string | null
          court?: string | null
          created_at?: string
          created_by?: string | null
          distribution_date?: string | null
          id?: string
          internal_number?: string | null
          is_deleted?: boolean
          jurisdiction?: string | null
          notes?: string | null
          responsible_id?: string | null
          status?: Database["public"]["Enums"]["process_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "processes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string | null
          client_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_at: string | null
          escalation_level: number
          id: string
          is_deleted: boolean
          last_escalated_at: string | null
          priority: Database["public"]["Enums"]["task_priority"]
          process_id: string | null
          sla_hours: number | null
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          escalation_level?: number
          id?: string
          is_deleted?: boolean
          last_escalated_at?: string | null
          priority?: Database["public"]["Enums"]["task_priority"]
          process_id?: string | null
          sla_hours?: number | null
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          escalation_level?: number
          id?: string
          is_deleted?: boolean
          last_escalated_at?: string | null
          priority?: Database["public"]["Enums"]["task_priority"]
          process_id?: string | null
          sla_hours?: number | null
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "processes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          author_id: string | null
          body: string | null
          client_id: string | null
          created_at: string
          direction: Database["public"]["Enums"]["wa_direction"]
          error: string | null
          external_id: string | null
          id: string
          media_type: string | null
          media_url: string | null
          phone: string
          raw: Json | null
          status: Database["public"]["Enums"]["wa_status"]
          updated_at: string
          zaap_id: string | null
        }
        Insert: {
          author_id?: string | null
          body?: string | null
          client_id?: string | null
          created_at?: string
          direction: Database["public"]["Enums"]["wa_direction"]
          error?: string | null
          external_id?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          phone: string
          raw?: Json | null
          status?: Database["public"]["Enums"]["wa_status"]
          updated_at?: string
          zaap_id?: string | null
        }
        Update: {
          author_id?: string | null
          body?: string | null
          client_id?: string | null
          created_at?: string
          direction?: Database["public"]["Enums"]["wa_direction"]
          error?: string | null
          external_id?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          phone?: string
          raw?: Json | null
          status?: Database["public"]["Enums"]["wa_status"]
          updated_at?: string
          zaap_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      escalate_overdue_tasks: {
        Args: never
        Returns: {
          alerts_created: number
          escalated: number
          reopened: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      mark_overdue_installments: { Args: never; Returns: number }
      office_kpis: { Args: never; Returns: Json }
    }
    Enums: {
      alert_kind:
        | "task_overdue"
        | "task_escalated"
        | "task_reopened"
        | "sla_breach"
        | "financial"
        | "manual"
        | "installment_overdue"
      alert_severity: "info" | "warning" | "critical"
      app_role:
        | "super_admin"
        | "juridico"
        | "comercial"
        | "financeiro"
        | "estagiario"
        | "kelly"
        | "coordenador"
        | "supervisor"
        | "recepcao"
      billing_type: "avulso" | "entrada_parcelas" | "recorrente" | "exito"
      contract_status:
        | "rascunho"
        | "ativo"
        | "suspenso"
        | "concluido"
        | "cancelado"
      document_category:
        | "contrato"
        | "procuracao"
        | "rg_cpf"
        | "comprovante"
        | "peticao"
        | "decisao"
        | "laudo"
        | "financeiro"
        | "outro"
      event_status: "agendado" | "realizado" | "cancelado" | "remarcado"
      event_type:
        | "audiencia"
        | "prazo"
        | "reuniao"
        | "bloco"
        | "atendimento"
        | "outro"
      insight_kind:
        | "oportunidade"
        | "risco"
        | "produtividade"
        | "financeiro"
        | "operacional"
      installment_status: "pendente" | "paga" | "atrasada" | "cancelada"
      lead_priority: "baixa" | "media" | "alta" | "critica"
      lead_stage:
        | "novo_lead"
        | "triagem"
        | "consulta_agendada"
        | "consulta_realizada"
        | "proposta_enviada"
        | "negociacao"
        | "contrato_assinado"
        | "documentacao"
        | "processo_ativo"
        | "cliente_encerrado"
      process_status:
        | "ativo"
        | "suspenso"
        | "arquivado"
        | "sentenciado"
        | "recurso"
      task_priority: "baixa" | "media" | "alta" | "critica"
      task_status: "todo" | "doing" | "done" | "blocked"
      wa_direction: "in" | "out"
      wa_status:
        | "queued"
        | "sent"
        | "delivered"
        | "read"
        | "failed"
        | "received"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      alert_kind: [
        "task_overdue",
        "task_escalated",
        "task_reopened",
        "sla_breach",
        "financial",
        "manual",
        "installment_overdue",
      ],
      alert_severity: ["info", "warning", "critical"],
      app_role: [
        "super_admin",
        "juridico",
        "comercial",
        "financeiro",
        "estagiario",
        "kelly",
        "coordenador",
        "supervisor",
        "recepcao",
      ],
      billing_type: ["avulso", "entrada_parcelas", "recorrente", "exito"],
      contract_status: [
        "rascunho",
        "ativo",
        "suspenso",
        "concluido",
        "cancelado",
      ],
      document_category: [
        "contrato",
        "procuracao",
        "rg_cpf",
        "comprovante",
        "peticao",
        "decisao",
        "laudo",
        "financeiro",
        "outro",
      ],
      event_status: ["agendado", "realizado", "cancelado", "remarcado"],
      event_type: [
        "audiencia",
        "prazo",
        "reuniao",
        "bloco",
        "atendimento",
        "outro",
      ],
      insight_kind: [
        "oportunidade",
        "risco",
        "produtividade",
        "financeiro",
        "operacional",
      ],
      installment_status: ["pendente", "paga", "atrasada", "cancelada"],
      lead_priority: ["baixa", "media", "alta", "critica"],
      lead_stage: [
        "novo_lead",
        "triagem",
        "consulta_agendada",
        "consulta_realizada",
        "proposta_enviada",
        "negociacao",
        "contrato_assinado",
        "documentacao",
        "processo_ativo",
        "cliente_encerrado",
      ],
      process_status: [
        "ativo",
        "suspenso",
        "arquivado",
        "sentenciado",
        "recurso",
      ],
      task_priority: ["baixa", "media", "alta", "critica"],
      task_status: ["todo", "doing", "done", "blocked"],
      wa_direction: ["in", "out"],
      wa_status: ["queued", "sent", "delivered", "read", "failed", "received"],
    },
  },
} as const
