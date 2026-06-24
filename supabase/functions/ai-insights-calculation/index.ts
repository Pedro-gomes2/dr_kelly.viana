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

  // TODO: Aggregate task data and calculate metrics
  // For now, return calculation stub
  return {
    type: "productivity",
    period_days: days,
    calculated_at: new Date().toISOString(),
    metrics: {
      total_tasks: tasks?.length || 0,
      completed: tasks?.filter((t: any) => t.status === "completed").length || 0,
      overdue: tasks?.filter((t: any) => t.status === "open" && t.due_at && new Date(t.due_at) < new Date()).length || 0,
    },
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
  let atRiskCount = 0;

  (parcelas || []).forEach((p: any) => {
    const dueDate = new Date(p.due_date);
    if (dueDate <= forecastDate && dueDate > now) {
      revenuePredicted += p.amount || 0;
    }
    if (dueDate < now && p.status !== "paid") {
      atRiskCount++;
    }
  });

  // TODO: More sophisticated risk calculation
  return {
    type: "financial",
    period_days: days,
    calculated_at: new Date().toISOString(),
    metrics: {
      revenue_predicted: revenuePredicted,
      at_risk_contracts: atRiskCount,
    },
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
  const stageCounts = stages.reduce((acc, stage) => {
    acc[stage] = (leads || []).filter((l: any) => l.stage === stage).length;
    return acc;
  }, {} as Record<string, number>);

  const totalLeads = leads?.length || 1;
  const wonLeads = stageCounts["closed_won"] || 0;

  // TODO: More sophisticated funnel analysis
  return {
    type: "lead_intelligence",
    calculated_at: new Date().toISOString(),
    metrics: {
      total_leads: totalLeads,
      conversion_rate: wonLeads / totalLeads,
      by_stage: stageCounts,
    },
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
