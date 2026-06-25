import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.47.0";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") || "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
);

interface InsightCalculationRequest {
  pillar: "productivity" | "financial" | "lead_intelligence";
  teamMemberId?: string;
  days?: number;
}

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const payload: InsightCalculationRequest = await req.json();
    const { pillar, teamMemberId, days = 30 } = payload;

    console.log(`🧠 Iniciando cálculo de insights - ${pillar}`);

    let result;

    switch (pillar) {
      case "productivity":
        result = await calculateProductivityInsights(teamMemberId, days);
        break;
      case "financial":
        result = await calculateFinancialInsights(days);
        break;
      case "lead_intelligence":
        result = await calculateLeadIntelligence();
        break;
      default:
        throw new Error("Pillar desconhecido");
    }

    // Cache o resultado
    await cacheInsight(pillar, result);

    console.log(`✅ Cálculo concluído para ${pillar}`);

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("❌ Erro no cálculo:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});

/**
 * Calculate productivity insights from tasks
 * Analyzes: completed tasks, overdue, abandoned, bottlenecks
 */
async function calculateProductivityInsights(teamMemberId?: string, days: number = 30) {
  const daysAgo = new Date();
  daysAgo.setDate(daysAgo.getDate() - days);

  // Query tasks
  let query = supabase
    .from("tasks")
    .select("*, assigned_profile:assigned_to(id, name)")
    .eq("is_deleted", false)
    .gte("created_at", daysAgo.toISOString());

  if (teamMemberId) {
    query = query.eq("assigned_to", teamMemberId);
  }

  const { data: tasks, error } = await query;

  if (error) throw error;

  // Aggregate by team member
  const tasksByUser = new Map<string, any>();

  (tasks || []).forEach((task: any) => {
    const userId = task.assigned_to || "unassigned";
    const userName = task.assigned_profile?.name || "Sem responsável";

    if (!tasksByUser.has(userId)) {
      tasksByUser.set(userId, {
        userId,
        userName,
        completed: 0,
        overdue: 0,
        open: 0,
        abandoned: 0,
        totalTasks: 0
      });
    }

    const user = tasksByUser.get(userId)!;
    user.totalTasks++;

    const now = new Date();

    if (task.status === "completed") {
      user.completed++;
    } else if (task.status === "open" && task.due_at && new Date(task.due_at) < now) {
      user.overdue++;
    } else if (task.status === "open") {
      user.open++;
    } else if (task.status === "abandoned") {
      user.abandoned++;
    }
  });

  // Calculate efficiency scores
  const members = Array.from(tasksByUser.values()).map((user: any) => {
    const efficiency = user.totalTasks > 0
      ? Math.round((user.completed / user.totalTasks) * 100)
      : 0;

    return {
      ...user,
      efficiency_score: efficiency,
      completion_rate: efficiency,
      overdue_rate: user.totalTasks > 0 ? Math.round((user.overdue / user.totalTasks) * 100) : 0
    };
  });

  // Find bottleneck
  const bottleneck = members.reduce((prev: any, current: any) => {
    const prevBottleneck = prev.overdue_rate || 0;
    const currentBottleneck = current.overdue_rate || 0;
    return currentBottleneck > prevBottleneck ? current : prev;
  });

  // Find top performer
  const topPerformer = members.reduce((prev: any, current: any) => {
    return current.efficiency_score > prev.efficiency_score ? current : prev;
  });

  return {
    type: "productivity",
    period_days: days,
    calculated_at: new Date().toISOString(),
    metrics: {
      total_tasks: tasks?.length || 0,
      completed: tasks?.filter((t: any) => t.status === "completed").length || 0,
      overdue: tasks?.filter((t: any) => t.status === "open" && t.due_at && new Date(t.due_at) < new Date()).length || 0,
      team_efficiency: members.length > 0
        ? Math.round(members.reduce((sum: number, m: any) => sum + m.efficiency_score, 0) / members.length)
        : 0,
      top_performer: topPerformer?.userName || "N/A",
      bottleneck_area: bottleneck?.userName || "Nenhum",
      members: members
    }
  };
}

/**
 * Calculate financial insights from contracts and installments
 * Predicts revenue, identifies default risk
 */
async function calculateFinancialInsights(days: number = 30) {
  const now = new Date();
  const forecastDate = new Date();
  forecastDate.setDate(forecastDate.getDate() + days);

  // Query parcelas
  const { data: parcelas, error } = await supabase
    .from("parcelas")
    .select("*")
    .eq("is_deleted", false);

  if (error) throw error;

  let revenuePredicted = 0;
  let revenuePaid = 0;
  let atRiskCount = 0;
  let atRiskValue = 0;
  let totalOverdueDays = 0;

  (parcelas || []).forEach((p: any) => {
    const dueDate = new Date(p.due_date);
    const amount = p.amount || 0;

    // Revenue prediction
    if (dueDate <= forecastDate && dueDate > now) {
      revenuePredicted += amount;
    }

    // Already paid
    if (p.status === "paid") {
      revenuePaid += amount;
    }

    // At risk (overdue and not paid)
    if (dueDate < now && p.status !== "paid") {
      atRiskCount++;
      atRiskValue += amount;
      totalOverdueDays += Math.floor(
        (now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
      );
    }
  });

  // Calculate risk percentage
  const totalParcelas = parcelas?.length || 1;
  const defaultRisk = Math.min(100, (atRiskCount / totalParcelas) * 100);

  // Calculate growth
  const monthlyAverage = revenuePaid / (days / 30);
  const growth = monthlyAverage > 0
    ? ((revenuePredicted - monthlyAverage) / monthlyAverage) * 100
    : 0;

  return {
    type: "financial",
    period_days: days,
    calculated_at: new Date().toISOString(),
    metrics: {
      revenue_predicted: Math.round(revenuePredicted),
      revenue_paid: Math.round(revenuePaid),
      revenue_monthly_average: Math.round(monthlyAverage),
      growth_percentage: Math.round(growth),
      at_risk_contracts: atRiskCount,
      at_risk_value: Math.round(atRiskValue),
      default_risk_percentage: Math.round(defaultRisk),
      days_overdue_avg: atRiskCount > 0
        ? Math.round(totalOverdueDays / atRiskCount)
        : 0,
      health_status: defaultRisk > 30
        ? "critical"
        : defaultRisk > 15
          ? "warning"
          : "healthy"
    }
  };
}

/**
 * Calculate lead intelligence from leads
 * Analyzes: conversion rates by stage, loss reasons
 */
async function calculateLeadIntelligence() {
  const { data: leads, error } = await supabase
    .from("leads")
    .select("*")
    .eq("is_deleted", false);

  if (error) throw error;

  const stages = ["prospect", "qualified", "proposal", "negotiation", "closed_won", "closed_lost"];
  const stageMetrics: Record<string, any> = {};
  const lossReasons: Record<string, number> = {};

  stages.forEach((stage) => {
    stageMetrics[stage] = {
      count: 0,
      totalValue: 0,
      avgDays: 0,
      daysArr: [] as number[]
    };
  });

  // Analyze leads
  (leads || []).forEach((lead: any) => {
    const stage = lead.stage || "prospect";
    if (stageMetrics[stage]) {
      stageMetrics[stage].count++;
      stageMetrics[stage].totalValue += lead.estimated_value || 0;

      if (lead.created_at && lead.updated_at) {
        const days = Math.floor(
          (new Date(lead.updated_at).getTime() - new Date(lead.created_at).getTime()) /
          (1000 * 60 * 60 * 24)
        );
        stageMetrics[stage].daysArr.push(Math.max(1, days));
      }

      if (stage === "closed_lost" && lead.loss_reason) {
        lossReasons[lead.loss_reason] = (lossReasons[lead.loss_reason] || 0) + 1;
      }
    }
  });

  // Calculate averages
  Object.values(stageMetrics).forEach((metric: any) => {
    if (metric.daysArr.length > 0) {
      metric.avgDays = Math.round(
        metric.daysArr.reduce((a: number, b: number) => a + b, 0) / metric.daysArr.length
      );
    }
    delete metric.daysArr;
  });

  const totalLeads = leads?.length || 1;
  const wonLeads = stageMetrics["closed_won"].count || 0;
  const lostLeads = stageMetrics["closed_lost"].count || 0;

  // Calculate conversion quality
  const conversionRate = wonLeads / totalLeads;
  const quality = conversionRate > 0.3 ? "high" : conversionRate > 0.1 ? "medium" : "low";

  // Find top loss reason
  const topLossReason = Object.entries(lossReasons).sort(([, a], [, b]) => b - a)[0]?.[0] || null;

  // Find biggest opportunity (highest count with low conversion)
  const opportunityEntries = Object.entries(stageMetrics)
    .filter(([stage]) => !["closed_won", "closed_lost"].includes(stage));

  let opportunity: any = { stage: "prospect", count: 0, avgDays: 0 };

  opportunityEntries.forEach(([stage, metrics]: any) => {
    if (metrics.count > opportunity.count) {
      opportunity = { stage, count: metrics.count, avgDays: metrics.avgDays || 0 };
    }
  });

  return {
    type: "lead_intelligence",
    calculated_at: new Date().toISOString(),
    metrics: {
      total_leads: totalLeads,
      won_leads: wonLeads,
      lost_leads: lostLeads,
      conversion_rate: Math.round(conversionRate * 100),
      conversion_quality: quality,
      by_stage: stageMetrics,
      top_loss_reason: topLossReason,
      biggest_opportunity: {
        stage: opportunity.stage,
        count: opportunity.count,
        avgDaysInStage: opportunity.avgDays
      }
    }
  };
}

/**
 * Cache insight calculation in ai_insights_cache
 */
async function cacheInsight(pillarType: string, result: any) {
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 6); // Expire in 6 hours

  const { error } = await supabase.from("ai_insights_cache").upsert({
    insight_type: pillarType,
    metric_key: `${pillarType}_full_report`,
    metric_value: result,
    calculated_at: new Date().toISOString(),
    expires_at: expiresAt.toISOString(),
  });

  if (error) {
    console.warn("Erro ao cachear insight:", error);
    // Don't throw - caching failure shouldn't break the response
  }
}

/**
 * Edge Function scheduled execution example
 * Can be scheduled via:
 * 1. Supabase cron extension (pg_cron)
 * 2. External scheduler (e.g., GitHub Actions)
 * 3. Manual trigger: supabase functions invoke ai-insights-calculation
 *
 * Example cron job setup:
 * SELECT cron.schedule('calculate-insights', '0 * * * *', 'SELECT http_post(...)');
 */
