// Court Integration Types

export type CourtSystem = 'cnj' | 'inss' | 'tj' | 'trt';
export type CourtDocumentType = 'ruling' | 'decision' | 'hearing_notice' | 'appeal' | 'petition';
export type HearingStatus = 'scheduled' | 'adjourned' | 'held' | 'cancelled' | 'postponed';
export type CaseStatusType = 'pending' | 'active' | 'suspended' | 'concluded' | 'appealed';

export interface CourtIntegration {
  id: string;
  process_id: string;
  court_system: CourtSystem;
  external_id: string;
  last_synced_at: string | null;
  sync_status: string;
  sync_error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourtDocument {
  id: string;
  court_integration_id: string;
  document_type: CourtDocumentType;
  title: string | null;
  document_date: string | null;
  content: string | null;
  pdf_url: string | null;
  importance_score: number;
  status: string;
  created_at: string;
}

export interface CourtHearing {
  id: string;
  court_integration_id: string;
  hearing_date: string;
  hearing_time: string | null;
  court_room: string | null;
  judge_name: string | null;
  status: HearingStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourtCaseStatus {
  id: string;
  court_integration_id: string;
  status_type: CaseStatusType;
  status_date: string;
  description: string | null;
  recorded_at: string;
}

export interface CourtSyncResult {
  court_system: CourtSystem;
  success: boolean;
  documents_count: number;
  hearings_count: number;
  error?: string;
}
