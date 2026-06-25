// IA Gerencial (3-Pilares) Types

export type InsightType = 'productivity' | 'financial' | 'lead_intelligence';

// ============================================================================
// PILLAR 1: PRODUCTIVITY INSIGHTS
// ============================================================================

export interface ProductivityMetric {
  id: string;
  team_member_id: string;
  date_recorded: string;
  tasks_completed: number;
  tasks_overdue: number;
  tasks_abandoned: number;
  processes_updated: number;
  bottleneck_area: string | null;
  efficiency_score: number | null;
  created_at: string;
}

export interface ProductivityInsight {
  team_member_id: string;
  team_member_name: string;
  period_days: number;
  tasks_completed: number;
  tasks_overdue: number;
  tasks_abandoned: number;
  efficiency_score: number; // 0-100
  bottleneck_area: string | null;
  bottleneck_severity: 'low' | 'medium' | 'high';
  recommendation: string;
  trend: 'improving' | 'stable' | 'declining';
}

export interface TeamProductivityReport {
  report_date: string;
  period_days: number;
  team_members: ProductivityInsight[];
  top_performer: {
    name: string;
    efficiency_score: number;
  };
  most_blocked_area: string;
  urgent_actions: string[];
}

// ============================================================================
// PILLAR 2: FINANCIAL FORECASTING
// ============================================================================

export interface FinancialForecast {
  id: string;
  forecast_period: string; // '30', '90', '365'
  revenue_predicted: number;
  revenue_baseline: number;
  default_risk: number; // 0-100
  at_risk_contracts: string[]; // contract IDs
  trend_direction: 'up' | 'down' | 'stable';
  confidence_level: number; // 0-100
  calculated_at: string;
  updated_at: string;
}

export interface FinancialInsight {
  forecast_period: number; // days
  revenue_predicted: number;
  revenue_baseline: number;
  growth_percentage: number;
  default_risk: number;
  default_risk_level: 'low' | 'medium' | 'high';
  at_risk_contracts: {
    count: number;
    total_value: number;
    days_overdue_avg: number;
  };
  recommendation: string;
  confidence: number;
}

export interface FinancialForecastReport {
  report_date: string;
  forecasts: {
    days_30: FinancialInsight;
    days_90: FinancialInsight;
    days_365: FinancialInsight;
  };
  overall_trend: 'up' | 'down' | 'stable';
  urgent_actions: string[];
}

// ============================================================================
// PILLAR 3: LEAD INTELLIGENCE
// ============================================================================

export interface LeadIntelligence {
  id: string;
  stage: string; // 'prospect', 'contacted', 'proposal', etc
  conversion_rate: number;
  loss_reason_distribution: Record<string, number>;
  win_pattern_keywords: string[];
  opportunity_score: number;
  sample_size: number;
  analyzed_at: string;
}

export interface LeadStageInsight {
  stage: string;
  total_leads: number;
  conversion_rate: number;
  conversion_quality: 'low' | 'medium' | 'high';
  top_loss_reasons: Array<{
    reason: string;
    count: number;
    percentage: number;
  }>;
  win_patterns: string[];
  opportunity_score: number;
  time_to_advance_days_avg: number;
  recommendation: string;
}

export interface LeadIntelligenceReport {
  report_date: string;
  funnel: LeadStageInsight[];
  overall_conversion_rate: number;
  conversion_quality: 'low' | 'medium' | 'high';
  top_loss_reason_across_funnel: string;
  biggest_opportunity: {
    stage: string;
    reason: string;
  };
  urgent_actions: string[];
}

// ============================================================================
// COMBINED 3-PILLAR REPORT
// ============================================================================

export interface IA3PillarReport {
  report_date: string;
  productivity: TeamProductivityReport;
  financial: FinancialForecastReport;
  leads: LeadIntelligenceReport;
  executive_summary: {
    status: 'excellent' | 'good' | 'needs_attention' | 'critical';
    key_metrics: string[];
    urgent_actions: string[];
  };
}

export interface AIInsightCache {
  id: string;
  insight_type: InsightType;
  metric_key: string | null;
  metric_value: Record<string, any> | null;
  calculation_params: Record<string, any> | null;
  calculated_at: string;
  expires_at: string | null;
  team_member_id: string | null;
}
