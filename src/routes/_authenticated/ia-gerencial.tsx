import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { IAGerencialDashboard } from "@/components/ia-gerencial";

export const Route = createFileRoute("/_authenticated/ia-gerencial")({
  head: () => ({
    meta: [{ title: "IA Gerencial — 3 Pilares" }],
  }),
  component: IAGerencialPage,
});

function IAGerencialPage() {
  return (
    <AppShell
      title="IA Gerencial"
      subtitle="Análise inteligente de produtividade, financeiro e comercial"
    >
      <IAGerencialDashboard />
    </AppShell>
  );
}
