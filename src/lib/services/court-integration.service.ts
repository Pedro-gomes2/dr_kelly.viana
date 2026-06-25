import { supabase } from "@/integrations/supabase/client";
import type { CourtIntegration, CourtDocument, CourtHearing, CourtSyncResult } from "@/lib/court-integration-types";

/**
 * Court Integration Service
 * Handles syncing with external court systems: CNJ, INSS, TJ, TRT
 */
export class CourtIntegrationService {
  /**
   * Sync a process from CNJ (Conselho Nacional de Justiça)
   * Unified court case tracking system
   */
  static async syncProcessFromCNJ(processId: string, cnjNumber: string): Promise<CourtSyncResult> {
    try {
      // TODO: Implement CNJ API call
      // For now, this is a stub that returns a mock result
      const { data: integration, error: fetchError } = await supabase
        .from("court_integrations")
        .select("*")
        .eq("process_id", processId)
        .eq("court_system", "cnj")
        .single();

      if (!integration) {
        const { error: insertError } = await supabase
          .from("court_integrations")
          .insert({
            process_id: processId,
            court_system: "cnj",
            external_id: cnjNumber,
            sync_status: "pending",
          });

        if (insertError) throw insertError;
      }

      return {
        court_system: "cnj",
        success: true,
        documents_count: 0,
        hearings_count: 0,
      };
    } catch (error) {
      return {
        court_system: "cnj",
        success: false,
        documents_count: 0,
        hearings_count: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Sync INSS benefit status (Federal Pension System)
   */
  static async syncINSSBenefit(clientId: string, benefitNumber: string): Promise<CourtSyncResult> {
    try {
      // TODO: Implement INSS API call
      // For now, this is a stub

      return {
        court_system: "inss",
        success: true,
        documents_count: 0,
        hearings_count: 0,
      };
    } catch (error) {
      return {
        court_system: "inss",
        success: false,
        documents_count: 0,
        hearings_count: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Sync TJ (State Court) or TRT (Labor Court) case status
   */
  static async syncCourtCaseStatus(courtIntegrationId: string): Promise<CourtSyncResult> {
    try {
      const { data: integration, error: fetchError } = await supabase
        .from("court_integrations")
        .select("*")
        .eq("id", courtIntegrationId)
        .single();

      if (fetchError) throw fetchError;

      // TODO: Implement TJ/TRT API call based on integration.court_system

      // Update last_synced_at
      const { error: updateError } = await supabase
        .from("court_integrations")
        .update({
          sync_status: "synced",
          last_synced_at: new Date().toISOString(),
        })
        .eq("id", courtIntegrationId);

      if (updateError) throw updateError;

      return {
        court_system: integration.court_system,
        success: true,
        documents_count: 0,
        hearings_count: 0,
      };
    } catch (error) {
      return {
        court_system: "tj",
        success: false,
        documents_count: 0,
        hearings_count: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Poll all pending court cases for updates
   * Called by Edge Function every 6 hours
   */
  static async pollAllPendingCases(): Promise<{ success: number; failed: number; errors: string[] }> {
    try {
      const { data: integrations, error } = await supabase
        .from("court_integrations")
        .select("*")
        .neq("sync_status", "synced");

      if (error) throw error;

      const errors: string[] = [];
      let success = 0;
      let failed = 0;

      for (const integration of integrations || []) {
        const result = await this.syncCourtCaseStatus(integration.id);
        if (result.success) {
          success++;
        } else {
          failed++;
          if (result.error) errors.push(`${integration.id}: ${result.error}`);
        }
      }

      return { success, failed, errors };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Extract and store a court document
   */
  static async extractCourtDocument(
    courtIntegrationId: string,
    documentType: "ruling" | "decision" | "hearing_notice" | "appeal" | "petition",
    pdfUrl: string
  ): Promise<CourtDocument | null> {
    try {
      // TODO: Implement PDF extraction and AI parsing

      const { data, error } = await supabase
        .from("court_documents")
        .insert({
          court_integration_id: courtIntegrationId,
          document_type: documentType,
          pdf_url: pdfUrl,
          status: "new",
          importance_score: 50,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error extracting court document:", error);
      return null;
    }
  }

  /**
   * Get all court integrations for a process
   */
  static async getCourtIntegrations(processId: string): Promise<CourtIntegration[]> {
    const { data, error } = await supabase
      .from("court_integrations")
      .select("*")
      .eq("process_id", processId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get all court documents for an integration
   */
  static async getCourtDocuments(courtIntegrationId: string): Promise<CourtDocument[]> {
    const { data, error } = await supabase
      .from("court_documents")
      .select("*")
      .eq("court_integration_id", courtIntegrationId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get upcoming hearings
   */
  static async getUpcomingHearings(processId: string): Promise<CourtHearing[]> {
    const { data: integrations } = await this.getCourtIntegrations(processId);
    if (!integrations?.length) return [];

    const integrationIds = integrations.map((i) => i.id);
    const { data, error } = await supabase
      .from("court_hearings")
      .select("*")
      .in("court_integration_id", integrationIds)
      .gte("hearing_date", new Date().toISOString())
      .order("hearing_date", { ascending: true });

    if (error) throw error;
    return data || [];
  }
}
