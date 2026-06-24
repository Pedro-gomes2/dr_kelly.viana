import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type InsightOut = {
  kind: "oportunidade" | "risco" | "produtividade" | "financeiro" | "operacional";
  severity: "info" | "warning" | "critical";
  title: string;
  content: string;
};

export const generateInsights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;

    // 1) Pull KPIs from DB
    const { data: kpis, error: kErr } = await supabase.rpc("office_kpis");
    if (kErr) throw new Error(kErr.message);

    // 2) Call Lovable AI Gateway
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      // Fallback heuristic insights without AI
      const heur = heuristicInsights(kpis as Record<string, number>);
      await persistInsights(supabase, heur, "heuristic");
      return { insights: heur, source: "heuristic" as const };
    }

    const prompt = [
      "Você é o copiloto gerencial de um escritório jurídico (Dra. Kelly Viana).",
      "Receba os KPIs do dia em JSON e devolva ATÉ 5 insights acionáveis,",
      "cada um com kind (oportunidade|risco|produtividade|financeiro|operacional),",
      "severity (info|warning|critical), title (até 70 chars) e content (até 220 chars, direto e prático).",
      "Responda APENAS um JSON: { \"insights\": [...] }. Sem markdown, sem comentários.",
      "",
      "KPIs:",
      JSON.stringify(kpis, null, 2),
    ].join("\n");

    let parsed: { insights: InsightOut[] } | null = null;
    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: "Você é um analista executivo direto e prático." },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        console.error("AI gateway failed", res.status, t);
        throw new Error(`AI ${res.status}`);
      }
      const data = await res.json();
      const text: string = data?.choices?.[0]?.message?.content ?? "";
      parsed = JSON.parse(text);
    } catch (e) {
      console.error("AI insight error", e);
    }

    const list = (parsed?.insights ?? heuristicInsights(kpis as Record<string, number>)).slice(0, 5);
    await persistInsights(supabase, list, parsed ? "ai:gemini-2.5-flash" : "heuristic");
    return { insights: list, source: parsed ? ("ai" as const) : ("heuristic" as const) };
  });

function heuristicInsights(k: Record<string, number>): InsightOut[] {
  const out: InsightOut[] = [];
  if ((k.overdue_count ?? 0) > 0) {
    out.push({
      kind: "financeiro",
      severity: "critical",
      title: `${k.overdue_count} parcela(s) em atraso · R$ ${Number(k.overdue_amount).toFixed(2)}`,
      content: "Acione a régua de cobrança imediatamente. Priorize contratos com mais de 3 dias de atraso.",
    });
  }
  if ((k.tasks_overdue ?? 0) > 0) {
    out.push({
      kind: "operacional",
      severity: "warning",
      title: `${k.tasks_overdue} tarefa(s) com SLA estourado`,
      content: "O motor de escalonamento já elevou a prioridade. Redistribua entre os colaboradores.",
    });
  }
  if ((k.leads_total ?? 0) > 0) {
    const conv = ((k.leads_won ?? 0) / k.leads_total) * 100;
    out.push({
      kind: "oportunidade",
      severity: conv < 20 ? "warning" : "info",
      title: `Conversão atual: ${conv.toFixed(1)}%`,
      content:
        conv < 20
          ? "Conversão abaixo do esperado. Revise os scripts de triagem e consulta."
          : "Boa taxa de conversão. Foque em escalar fontes de aquisição com melhor desempenho.",
    });
  }
  out.push({
    kind: "financeiro",
    severity: "info",
    title: `Faturamento últimos 30 dias: R$ ${Number(k.revenue_paid_30d ?? 0).toFixed(2)}`,
    content: `Valor contratado ativo: R$ ${Number(k.contracted_value ?? 0).toFixed(2)} · em aberto: R$ ${Number(k.open_amount ?? 0).toFixed(2)}.`,
  });
  return out;
}

async function persistInsights(supabase: any, list: InsightOut[], source: string) {
  if (list.length === 0) return;
  const rows = list.map((i) => ({
    kind: i.kind,
    severity: i.severity,
    title: i.title,
    content: i.content,
    generated_by: source,
  }));
  await supabase.from("insights").insert(rows);
}
