import { supabase } from "@/integrations/supabase/client";
import type {
  ProductivityInsight,
  TeamProductivityReport,
  FinancialInsight,
  FinancialForecastReport,
  LeadIntelligenceReport,
  IA3PillarReport,
  InsightType,
} from "@/lib/ai-insights-types";

/**
 * IA Gerencial Service (3-Pilares)
 * Generates insights for: Productivity, Financial Forecasting, Lead Intelligence
 */
export class AIInsightsService {
  // ============================================================================
  // PILLAR 1: PRODUCTIVITY INSIGHTS
  // ============================================================================

  /**
   * Generate productivity insights for a team member or entire team
   * Analyzes: tasks completed, overdue, abandoned, bottlenecks
   */
  static async generateProductivityInsights(
    teamMemberId?: string,
    days: number = 30
  ): Promise<TeamProductivityReport> {
    try {
      const daysAgo = new Date();
      daysAgo.setDate(daysAgo.getDate() - days);

      // Query tasks for the period
      let tasksQuery = supabase
        .from("tasks")
        .select("*, assigned_profile:assigned_to(id, name)")
        .eq("is_deleted", false)
        .gte("created_at", daysAgo.toISOString());

      if (teamMemberId) {
        tasksQuery = tasksQuery.eq("assigned_to", teamMemberId);
      }

      const { data: tasks, error } = await tasksQuery;
      if (error) throw error;

      // Aggregate by assigned user
      const memberMap = new Map<string, { name: string; completed: number; overdue: number; abandoned: number }>();

      (tasks || []).forEach((task: any) => {
        const userId = task.assigned_to;
        const userName = task.assigned_profile?.name || "Sem responsável";

        if (!memberMap.has(userId)) {
          memberMap.set(userId, { name: userName, completed: 0, overdue: 0, abandoned: 0 });
        }

        const member = memberMap.get(userId)!;
        const now = new Date();

        if (task.status === "completed") {
          member.completed++;
        } else if (task.status === "open" && task.due_at && new Date(task.due_at) < now) {
          member.overdue++;
        } else if (task.status === "abandoned") {
          member.abandoned++;
        }
      });

      // Convert map to team members array with efficiency scores
      const teamMembers = Array.from(memberMap.entries()).map(([userId, data]) => {
        const totalTasks = data.completed + data.overdue + data.abandoned;
        const efficiencyScore = totalTasks > 0 ? Math.round((data.completed / totalTasks) * 100) : 0;
        const bottleneckSeverity =
          data.overdue > data.completed * 0.2 ? "high" : data.overdue > 0 ? "medium" : "low";

        return {
          team_member_id: userId,
          team_member_name: data.name,
          tasks_completed: data.completed,
          tasks_overdue: data.overdue,
          tasks_abandoned: data.abandoned,
          efficiency_score: efficiencyScore,
          bottleneck_severity: bottleneckSeverity as "high" | "medium" | "low",
          bottleneck_area: bottleneckSeverity === "high" ? "Gestão de Prazos" : "",
          recommendation:
            bottleneckSeverity === "high"
              ? "Priorizar tarefas em atraso e avaliar carga de trabalho"
              : "",
        };
      });

      // Find top performer
      const topPerformer = teamMembers.reduce((best, current) => {
        return current.efficiency_score > best.efficiency_score ? current : best;
      }, teamMembers[0]);

      // Find most blocked area
      const blockedAreas = teamMembers
        .filter((m) => m.bottleneck_severity === "high")
        .map((m) => m.bottleneck_area);
      const mostBlockedArea = blockedAreas.length > 0 ? blockedAreas[0] : "Nenhuma bloqueada";

      return {
        report_date: new Date().toISOString().split("T")[0],
        period_days: days,
        team_members: teamMembers,
        top_performer: topPerformer
          ? {
              name: topPerformer.team_member_name,
              efficiency_score: topPerformer.efficiency_score,
            }
          : null,
        most_blocked_area: mostBlockedArea,
        urgent_actions: teamMembers
          .filter((m) => m.bottleneck_severity === "high")
          .map((m) => `${m.team_member_name}: ${m.recommendation}`),
      };
    } catch (error) {
      console.error("Error generating productivity insights:", error);
      // Return mock data on error to ensure UI doesn't break
      return {
        report_date: new Date().toISOString().split("T")[0],
        period_days: days,
        team_members: [],
        top_performer: null,
        most_blocked_area: "N/A",
        urgent_actions: [],
      };
    }
  }

  // ============================================================================
  // PILLAR 2: FINANCIAL FORECASTING
  // ============================================================================

  /**
   * Generate financial forecast for the next N days
   * Predicts revenue, identifies default risk, at-risk contracts
   */
  static async generateFinancialForecast(periodDays: 30 | 90 | 365): Promise<FinancialInsight> {
    try {
      const now = new Date();
      const forecastDate = new Date();
      forecastDate.setDate(forecastDate.getDate() + periodDays);

      // Query contracts and parcelas
      const { data: contracts, error: contractError } = await supabase
        .from("contracts")
        .select("*")
        .eq("is_deleted", false);

      if (contractError) throw contractError;

      const { data: installments, error: installmentsError } = await supabase
        .from("installments")
        .select("*")
        .eq("is_deleted", false);

      if (installmentsError) throw installmentsError;

      // Calculate revenue forecast based on scheduled installments within period
      let revenuePredicted = 0;
      let atRiskCount = 0;
      let atRiskValue = 0;
      let totalOverdueDays = 0;

      (installments || []).forEach((installment: any) => {
        const dueDate = new Date(installment.due_date);

        if (dueDate <= forecastDate && dueDate > now) {
          revenuePredicted += installment.amount || 0;
        }

        if (dueDate < now && installment.status !== "paid") {
          atRiskCount++;
          atRiskValue += installment.amount || 0;
          totalOverdueDays += Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
        }
      });

      const daysOverdueAvg = atRiskCount > 0 ? totalOverdueDays / atRiskCount : 0;

      // Calculate baseline (average monthly revenue)
      const monthlyAverage = revenuePredicted / (periodDays / 30);

      // Estimate default risk
      const defaultRisk = atRiskCount > 0 ? Math.min(100, (atRiskCount / (contracts?.length || 1)) * 100) : 0;
      const defaultRiskLevel: "low" | "medium" | "high" =
        defaultRisk > 30 ? "high" : defaultRisk > 15 ? "medium" : "low";

      return {
        forecast_period: periodDays,
        revenue_predicted: revenuePredicted,
        revenue_baseline: monthlyAverage,
        growth_percentage:
          monthlyAverage > 0 ? ((revenuePredicted - monthlyAverage) / monthlyAverage) * 100 : 0,
        default_risk: Math.round(defaultRisk),
        default_risk_level: defaultRiskLevel,
        at_risk_contracts: {
          count: atRiskCount,
          total_value: atRiskValue,
          days_overdue_avg: Math.round(daysOverdueAvg),
        },
        recommendation:
          defaultRiskLevel === "high"
            ? "Urgente: Contatar clientes em atraso e revisar política de cobrança"
            : defaultRiskLevel === "medium"
              ? "Atenção: Monitore closely os contratos próximos de vencer"
              : "Situação financeira saudável",
        confidence: 85,
      };
    } catch (error) {
      console.error("Error generating financial forecast:", error);
      // Return safe mock data on error
      return {
        forecast_period: periodDays,
        revenue_predicted: 0,
        revenue_baseline: 0,
        growth_percentage: 0,
        default_risk: 0,
        default_risk_level: "low",
        at_risk_contracts: {
          count: 0,
          total_value: 0,
          days_overdue_avg: 0,
        },
        recommendation: "Erro ao calcular previsão",
        confidence: 0,
      };
    }
  }

  /**
   * Generate complete financial forecast report
   */
  static async generateFinancialForecastReport(): Promise<FinancialForecastReport> {
    try {
      const forecast30 = await this.generateFinancialForecast(30);
      const forecast90 = await this.generateFinancialForecast(90);
      const forecast365 = await this.generateFinancialForecast(365);

      // Determine overall trend
      const trend30vs90 = forecast90.revenue_predicted > forecast30.revenue_predicted ? 1 : -1;
      const trend90vs365 = forecast365.revenue_predicted > forecast90.revenue_predicted ? 1 : -1;
      const overallTrend: "up" | "down" | "stable" =
        trend30vs90 > 0 && trend90vs365 > 0 ? "up" : trend30vs90 < 0 && trend90vs365 < 0 ? "down" : "stable";

      const urgentActions: string[] = [];
      if (forecast30.default_risk_level === "high") {
        urgentActions.push("Risco financeiro alto nos próximos 30 dias");
      }
      if (forecast30.at_risk_contracts.count > 0) {
        urgentActions.push(
          `${forecast30.at_risk_contracts.count} contratos em atraso - implementar cobrança`
        );
      }

      return {
        report_date: new Date().toISOString().split("T")[0],
        forecasts: {
          days_30: forecast30,
          days_90: forecast90,
          days_365: forecast365,
        },
        overall_trend: overallTrend,
        urgent_actions: urgentActions,
      };
    } catch (error) {
      console.error("Error generating financial forecast report:", error);
      // Return safe mock data on error
      return {
        report_date: new Date().toISOString().split("T")[0],
        forecasts: {
          days_30: {
            forecast_period: 30,
            revenue_predicted: 0,
            revenue_baseline: 0,
            growth_percentage: 0,
            default_risk: 0,
            default_risk_level: "low",
            at_risk_contracts: { count: 0, total_value: 0, days_overdue_avg: 0 },
            recommendation: "",
            confidence: 0,
          },
          days_90: {
            forecast_period: 90,
            revenue_predicted: 0,
            revenue_baseline: 0,
            growth_percentage: 0,
            default_risk: 0,
            default_risk_level: "low",
            at_risk_contracts: { count: 0, total_value: 0, days_overdue_avg: 0 },
            recommendation: "",
            confidence: 0,
          },
          days_365: {
            forecast_period: 365,
            revenue_predicted: 0,
            revenue_baseline: 0,
            growth_percentage: 0,
            default_risk: 0,
            default_risk_level: "low",
            at_risk_contracts: { count: 0, total_value: 0, days_overdue_avg: 0 },
            recommendation: "",
            confidence: 0,
          },
        },
        overall_trend: "stable",
        urgent_actions: [],
      };
    }
  }

  // ============================================================================
  // PILLAR 3: LEAD INTELLIGENCE
  // ============================================================================

  /**
   * Generate lead intelligence insights
   * Analyzes: conversion rates by stage, loss reasons, win patterns
   */
  static async generateLeadIntelligence(): Promise<LeadIntelligenceReport> {
    try {
      // Query all leads
      const { data: leads, error } = await supabase
        .from("leads")
        .select("*")
        .eq("is_deleted", false);

      if (error) throw error;

      // Define funnel stages
      const stages = ["prospect", "qualified", "proposal", "negotiation", "closed_won", "closed_lost"];
      const stageData: Record<string, { count: number; total_value: number; days: number[] }> = {};

      stages.forEach((stage) => {
        stageData[stage] = { count: 0, total_value: 0, days: [] };
      });

      // Aggregate leads by stage and calculate metrics
      const lossReasons: Record<string, number> = {};

      (leads || []).forEach((lead: any) => {
        const stage = lead.stage || "prospect";
        if (stageData[stage]) {
          stageData[stage].count++;
          stageData[stage].total_value += lead.estimated_value || 0;

          if (lead.created_at && lead.updated_at) {
            const days = Math.floor(
              (new Date(lead.updated_at).getTime() - new Date(lead.created_at).getTime()) /
                (1000 * 60 * 60 * 24)
            );
            stageData[stage].days.push(Math.max(1, days));
          }
        }

        if (stage === "closed_lost" && lead.loss_reason) {
          lossReasons[lead.loss_reason] = (lossReasons[lead.loss_reason] || 0) + 1;
        }
      });

      // Calculate conversion rates
      const totalLeads = leads?.length || 1;
      const wonLeads = stageData["closed_won"].count;
      const overallConversionRate = totalLeads > 0 ? wonLeads / totalLeads : 0;

      // Determine conversion quality
      const conversionQuality: "high" | "medium" | "low" =
        overallConversionRate > 0.3 ? "high" : overallConversionRate > 0.1 ? "medium" : "low";

      // Build funnel array
      const funnel = stages.map((stage) => ({
        stage,
        count: stageData[stage].count,
        conversion_rate: stageData[stage].count / Math.max(totalLeads, 1),
        total_value: stageData[stage].total_value,
        avg_cycle_days:
          stageData[stage].days.length > 0
            ? Math.round(
                stageData[stage].days.reduce((a, b) => a + b, 0) / stageData[stage].days.length
              )
            : 0,
      }));

      // Find top loss reason
      const topLossReason = Object.entries(lossReasons).sort(([, a], [, b]) => b - a)[0]?.[0] || null;

      // Find biggest opportunity (highest count with low conversion)
      const opportunity = funnel.reduce((best, current) => {
        if (current.stage === "closed_won" || current.stage === "closed_lost") return best;
        return current.count > best.count ? current : best;
      });

      return {
        report_date: new Date().toISOString().split("T")[0],
        funnel,
        overall_conversion_rate: overallConversionRate,
        conversion_quality: conversionQuality,
        top_loss_reason_across_funnel: topLossReason || "Sem dados",
        biggest_opportunity: {
          stage: opportunity.stage,
          reason: `${opportunity.count} leads em "${opportunity.stage}" - foco em qualificação`,
        },
        urgent_actions:
          wonLeads === 0
            ? ["Nenhuma venda fechada neste período - revisar estratégia de qualificação"]
            : [],
      };
    } catch (error) {
      console.error("Error generating lead intelligence:", error);
      // Return safe mock data on error
      return {
        report_date: new Date().toISOString().split("T")[0],
        funnel: [],
        overall_conversion_rate: 0,
        conversion_quality: "medium",
        top_loss_reason_across_funnel: null,
        biggest_opportunity: {
          stage: "prospect",
          reason: "Erro ao calcular oportunidade",
        },
        urgent_actions: [],
      };
    }
  }

  // ============================================================================
  // 3-PILLAR COMBINED REPORT
  // ============================================================================

  /**
   * Generate the complete 3-pillar IA Gerencial report
   * Combines: Productivity + Financial + Lead Intelligence
   */
  static async generate3PillarReport(): Promise<IA3PillarReport> {
    try {
      const productivity = await this.generateProductivityInsights(undefined, 30);
      const financial = await this.generateFinancialForecastReport();
      const leads = await this.generateLeadIntelligence();

      // Collect all urgent actions
      const allUrgentActions: string[] = [];
      allUrgentActions.push(...productivity.urgent_actions);
      allUrgentActions.push(...financial.urgent_actions);
      allUrgentActions.push(...leads.urgent_actions);

      // Determine overall status
      let overallStatus: "excellent" | "good" | "needs_attention" | "critical" = "good";

      if (allUrgentActions.length >= 3) {
        overallStatus = "critical";
      } else if (allUrgentActions.length >= 1) {
        overallStatus = "needs_attention";
      } else if (
        productivity.team_members.filter((m) => m.efficiency_score >= 80).length ===
          productivity.team_members.length &&
        financial.forecasts.days_30.default_risk_level === "low" &&
        leads.conversion_quality === "high"
      ) {
        overallStatus = "excellent";
      }

      // Generate key metrics summary
      const keyMetrics: string[] = [];

      const avgEfficiency =
        productivity.team_members.length > 0
          ? Math.round(
              productivity.team_members.reduce((sum, m) => sum + m.efficiency_score, 0) /
                productivity.team_members.length
            )
          : 0;

      keyMetrics.push(`Produtividade: ${avgEfficiency}% eficiência média`);
      keyMetrics.push(
        `Financeiro: R$ ${(financial.forecasts.days_30.revenue_predicted / 1000).toFixed(1)}k em 30 dias`
      );
      keyMetrics.push(
        `Comercial: ${(leads.overall_conversion_rate * 100).toFixed(1)}% de taxa de conversão`
      );

      return {
        report_date: new Date().toISOString().split("T")[0],
        productivity,
        financial,
        leads,
        executive_summary: {
          status: overallStatus,
          key_metrics: keyMetrics,
          urgent_actions: allUrgentActions.slice(0, 5), // Limit to 5 most urgent
        },
      };
    } catch (error) {
      console.error("Error generating 3-pillar report:", error);
      throw error;
    }
  }

  // ============================================================================
  // CACHING UTILITIES
  // ============================================================================

  /**
   * Get cached insight if valid (not expired)
   */
  static async getCachedInsight(type: InsightType, metricKey: string) {
    const { data, error } = await supabase
      .from("ai_insights_cache")
      .select("*")
      .eq("insight_type", type)
      .eq("metric_key", metricKey)
      .is("team_member_id", null)
      .single();

    if (error) return null;

    // Check if expired
    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      return null;
    }

    return data;
  }

  /**
   * Cache an insight for future use
   */
  static async cacheInsight(
    type: InsightType,
    metricKey: string,
    value: any,
    expiresInHours: number = 6
  ) {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + expiresInHours);

    const { error } = await supabase.from("ai_insights_cache").upsert({
      insight_type: type,
      metric_key: metricKey,
      metric_value: value,
      calculated_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
      team_member_id: null,
    });

    if (error) throw error;
  }

  /**
   * Invalidate cache for a specific insight type
   */
  static async invalidateCache(type: InsightType) {
    const { error } = await supabase
      .from("ai_insights_cache")
      .delete()
      .eq("insight_type", type);

    if (error) throw error;
  }
}
