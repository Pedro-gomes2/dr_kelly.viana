import { createFileRoute } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppShell } from "@/components/app-shell";
import { CourtDashboard, CourtDocumentViewer, CaseStatusTimeline } from "@/components/court-integration";

export const Route = createFileRoute("/_authenticated/court-integration")({
  head: () => ({
    meta: [{ title: "Integração com Tribunais — Dra. Kelly Viana" }],
  }),
  component: CourtIntegrationPage,
});

function CourtIntegrationPage() {
  return (
    <AppShell
      title="Integração com Tribunais"
      subtitle="Monitoramento de processos integrados com CNJ, INSS, TJ/TRT"
    >
      <Tabs defaultValue="dashboard" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-white/5">
          <TabsTrigger value="dashboard">📊 Dashboard</TabsTrigger>
          <TabsTrigger value="documentos">📄 Documentos</TabsTrigger>
          <TabsTrigger value="timeline">⏳ Linha do Tempo</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="mt-6">
          <CourtDashboard />
        </TabsContent>

        <TabsContent value="documentos" className="mt-6">
          <CourtDocumentViewer />
        </TabsContent>

        <TabsContent value="timeline" className="mt-6">
          <CaseStatusTimeline />
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
