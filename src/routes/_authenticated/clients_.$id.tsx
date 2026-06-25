import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, User2, Phone, Mail, MapPin, MessageCircle, Wallet, FileText,
  Scale, StickyNote, Send, ListTodo, Calendar as CalIcon, AlarmClock,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { STAGE_LABEL, PRIORITY_META as LEAD_PRIORITY, type LeadStage } from "@/lib/funnel";
import { PROCESS_STATUS_META, TASK_STATUS_META, PRIORITY_META, EVENT_TYPE_META, slaState, type EventType, type ProcessStatus, type TaskPriority, type TaskStatus } from "@/lib/operational";
import { WhatsAppPanel } from "@/components/whatsapp-panel";
import { ClientFinancialTab } from "@/components/ClientFinancialTab";
import { ClientDocumentsTab } from "@/components/ClientDocumentsTab";
import { EditDialogButton, type EditFieldConfig } from "@/components/EditDialog";
import { DeleteButton } from "@/components/delete-button";
import { ClientContextProvider, useClientContext } from "@/hooks/use-client-context";
import { ProcessDetailPanel } from "@/components/ProcessDetailPanel";
import { TaskDetailPanel } from "@/components/TaskDetailPanel";
import { NewTaskDialog } from "@/components/NewTaskDialog";
import { NewProcessDialog } from "@/components/NewProcessDialog";
import { ContractDetailPanel } from "@/components/ContractDetailPanel";
import { NewContractDialog } from "@/components/NewContractDialog";
import { EventDetailPanel } from "@/components/EventDetailPanel";
import { NewEventDialog } from "@/components/NewEventDialog";
import { NewLeadDialog } from "@/components/NewLeadDialog";

export const Route = createFileRoute("/_authenticated/clients_/$id")({
  head: () => ({ meta: [{ title: "Cliente 360° — Escritório Dra. Kelly Viana" }] }),
  component: Client360,
});

function Client360() {
  const { id } = Route.useParams();

  // Carregar dados compartilhados
  const { data: client, isLoading: clientLoading } = useQuery({
    queryKey: ["client", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: processes = [] } = useQuery({
    queryKey: ["client-processes", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("processes").select("*").eq("client_id", id).eq("is_deleted", false);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ["client-tasks", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("tasks").select("*").eq("client_id", id).eq("is_deleted", false);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: events = [] } = useQuery({
    queryKey: ["client-events", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").eq("client_id", id).eq("is_deleted", false);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: contracts = [] } = useQuery({
    queryKey: ["client-contracts", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts").select("*").eq("client_id", id).eq("is_deleted", false);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: leads = [] } = useQuery({
    queryKey: ["client-leads", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("leads").select("*").eq("client_id", id).eq("is_deleted", false);
      if (error) throw error;
      return data || [];
    },
  });

  if (clientLoading) {
    return <AppShell><div className="text-sm text-muted-foreground">Carregando...</div></AppShell>;
  }
  if (!client) {
    return (
      <AppShell title="Cliente não encontrado">
        <Link to="/clients" className="text-sm text-muted-foreground hover:text-foreground">← Voltar</Link>
      </AppShell>
    );
  }

  const initials = client.full_name.split(" ").slice(0, 2).map((n: string) => n[0]).join("").toUpperCase();

  return (
    <ClientContextProvider
      clientId={client.id}
      client={client}
      processes={processes}
      tasks={tasks}
      events={events}
      contracts={contracts}
      leads={leads}
    >
      <AppShell
        title={client.full_name}
        subtitle="Visão 360° do cliente"
        actions={
          <Link to="/clients" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Todos
          </Link>
        }
      >
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-strong relative mb-6 overflow-hidden rounded-2xl p-6"
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-fuchsia-500/15 blur-3xl" />
          <div className="relative flex flex-wrap items-start gap-5">
            <div className="grid h-16 w-16 place-items-center rounded-2xl gradient-neon text-lg font-semibold text-white neon-glow">
              {initials}
            </div>
            <div className="flex-1 min-w-[200px]">
              <h2 className="font-display text-2xl font-semibold">{client.full_name}</h2>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {client.cpf && <span>CPF {client.cpf}</span>}
                {client.email && <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{client.email}</span>}
                {client.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{client.phone}</span>}
                {(client.city || client.state) && (
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{[client.city, client.state].filter(Boolean).join(" / ")}</span>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        <Tabs defaultValue="overview">
          <TabsList className="bg-white/5">
            <TabsTrigger value="overview"><User2 className="mr-1.5 h-3.5 w-3.5" />Dados</TabsTrigger>
            <TabsTrigger value="processes"><Scale className="mr-1.5 h-3.5 w-3.5" />Processos</TabsTrigger>
            <TabsTrigger value="tasks"><ListTodo className="mr-1.5 h-3.5 w-3.5" />Tarefas</TabsTrigger>
            <TabsTrigger value="agenda"><CalIcon className="mr-1.5 h-3.5 w-3.5" />Agenda</TabsTrigger>
            <TabsTrigger value="contracts"><Wallet className="mr-1.5 h-3.5 w-3.5" />Contratos</TabsTrigger>
            <TabsTrigger value="leads"><Scale className="mr-1.5 h-3.5 w-3.5" />Leads</TabsTrigger>
            <TabsTrigger value="whatsapp"><MessageCircle className="mr-1.5 h-3.5 w-3.5" />WhatsApp</TabsTrigger>
            <TabsTrigger value="finance"><Wallet className="mr-1.5 h-3.5 w-3.5" />Financeiro</TabsTrigger>
            <TabsTrigger value="docs"><FileText className="mr-1.5 h-3.5 w-3.5" />Docs</TabsTrigger>
            <TabsTrigger value="notes"><StickyNote className="mr-1.5 h-3.5 w-3.5" />Notas</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4"><OverviewTab client={client} /></TabsContent>
          <TabsContent value="processes" className="mt-4"><ProcessesTab /></TabsContent>
          <TabsContent value="tasks" className="mt-4"><TasksTab /></TabsContent>
          <TabsContent value="agenda" className="mt-4"><EventsTab /></TabsContent>
          <TabsContent value="contracts" className="mt-4"><ContractsTab /></TabsContent>
          <TabsContent value="leads" className="mt-4"><LeadsTab clientId={client.id} /></TabsContent>
          <TabsContent value="whatsapp" className="mt-4">
            <WhatsAppPanel
              clientId={client.id}
              defaultPhone={client.whatsapp ?? client.phone ?? ""}
              clientName={client.full_name}
            />
          </TabsContent>
          <TabsContent value="finance" className="mt-4">
            <ClientFinancialTab clientId={client.id} />
          </TabsContent>
          <TabsContent value="docs" className="mt-4">
            <ClientDocumentsTab clientId={client.id} />
          </TabsContent>
          <TabsContent value="notes" className="mt-4"><NotesTab clientId={client.id} /></TabsContent>
        </Tabs>
      </AppShell>
    </ClientContextProvider>
  );
}

function OverviewTab({ client }: { client: any }) {
  const rows = [
    ["Nome", client.full_name],
    ["CPF", client.cpf],
    ["RG", client.rg],
    ["Data de nascimento", client.birth_date],
    ["E-mail", client.email],
    ["Telefone", client.phone],
    ["WhatsApp", client.whatsapp],
    ["Endereço", client.address],
    ["Cidade / UF", [client.city, client.state].filter(Boolean).join(" / ")],
    ["CEP", client.zip_code],
  ].filter(([, v]) => v);

  const editFields: EditFieldConfig[] = [
    { name: "full_name", label: "Nome Completo", type: "text", required: true },
    { name: "cpf", label: "CPF", type: "text", pattern: "^\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}$|^$" },
    { name: "rg", label: "RG", type: "text" },
    { name: "birth_date", label: "Data de Nascimento", type: "date" },
    { name: "email", label: "E-mail", type: "email" },
    { name: "phone", label: "Telefone", type: "tel" },
    { name: "whatsapp", label: "WhatsApp", type: "tel" },
    { name: "address", label: "Endereço", type: "text" },
    { name: "city", label: "Cidade", type: "text" },
    { name: "state", label: "UF", type: "text" },
    { name: "zip_code", label: "CEP", type: "text" },
    { name: "notes", label: "Observações", type: "textarea", rows: 4 },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <DeleteButton
          table="clients"
          id={client.id}
          name={client.full_name}
          onSuccess={() => window.location.href = '/clients'}
          size="sm"
        />
        <EditDialogButton
          title="Editar Dados do Cliente"
          description="Atualize os dados pessoais, contato e observações"
          tableName="clients"
          record={client}
          fields={editFields}
          label="Editar Dados"
          size="sm"
        />
      </div>
      <div className="glass grid gap-x-8 gap-y-3 rounded-2xl p-6 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k as string}>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</div>
            <div className="text-sm">{v as string}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LeadsTab({ clientId }: { clientId: string }) {
  const [newLeadDialogOpen, setNewLeadDialogOpen] = useState(false);

  const { data: leads = [] } = useQuery({
    queryKey: ["client-leads", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leads").select("*").eq("client_id", clientId).eq("is_deleted", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const leadEditFields: EditFieldConfig[] = [
    { name: "case_type", label: "Tipo de Caso", type: "text", required: true },
    {
      name: "stage",
      label: "Estágio",
      type: "select",
      options: Object.entries(STAGE_LABEL).map(([val, lbl]) => ({ value: val, label: lbl })),
    },
    {
      name: "priority",
      label: "Prioridade",
      type: "select",
      options: Object.entries(LEAD_PRIORITY).map(([val, obj]) => ({ value: val, label: obj.label })),
    },
    { name: "estimated_value", label: "Valor Estimado", type: "number" },
    { name: "notes", label: "Observações", type: "textarea", rows: 3 },
  ];

  if (leads.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button onClick={() => setNewLeadDialogOpen(true)} className="gap-2">
            + Novo Lead
          </Button>
        </div>
        <Soon
          title="Sem leads vinculados"
          text="Quando este cliente tiver leads, eles aparecerão aqui com histórico completo."
        />
        {/* Dialog para novo lead */}
        <NewLeadDialog
          open={newLeadDialogOpen}
          onOpenChange={setNewLeadDialogOpen}
          clientId={clientId}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setNewLeadDialogOpen(true)} className="gap-2">
          + Novo Lead
        </Button>
      </div>
      <div className="space-y-2">
        {leads.map((l: any) => (
          <div key={l.id} className="glass flex items-center justify-between gap-3 rounded-xl p-4">
            <div className="flex-1">
              <div className="text-sm font-medium">{l.case_type ?? "Caso sem categoria"}</div>
              <div className="text-xs text-muted-foreground">
                Estágio: {STAGE_LABEL[l.stage as LeadStage]} · Prioridade {LEAD_PRIORITY[l.priority as keyof typeof LEAD_PRIORITY].label}
              </div>
            </div>
            {l.estimated_value != null && (
              <div className="text-sm tabular-nums text-emerald-300/80">
                R$ {Number(l.estimated_value).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
            )}
            <div className="flex items-center gap-1">
              <DeleteButton
                table="leads"
                id={l.id}
                name={l.case_type}
                size="sm"
                variant="ghost"
                showIcon={true}
              />
              <EditDialogButton
                title="Editar Lead"
                tableName="leads"
                record={l}
                fields={leadEditFields}
                label="Editar"
                size="sm"
                variant="ghost"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Dialog para novo lead */}
      <NewLeadDialog
        open={newLeadDialogOpen}
        onOpenChange={setNewLeadDialogOpen}
        clientId={clientId}
      />
    </div>
  );
}

function ProcessesTab() {
  const { clientId, processes, expandedProcessId, setExpandedProcessId } = useClientContext();

  if (processes.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <NewProcessDialog clientId={clientId} />
        </div>
        <Soon title="Sem processos" text="Cadastre um processo aqui ou em /processos para vinculá-lo a este cliente." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Botão para criar novo processo */}
      <div className="flex justify-end">
        <NewProcessDialog clientId={clientId} />
      </div>

      {/* Grid com lista e painel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* COLUNA 1: Lista (60%) */}
        <div className="lg:col-span-2 space-y-2">
        {processes.map((p: any) => {
          const meta = PROCESS_STATUS_META[p.status as ProcessStatus];
          const isExpanded = expandedProcessId === p.id;

          return (
            <div
              key={p.id}
              onClick={() => setExpandedProcessId(p.id)}
              className={`glass flex items-center justify-between gap-3 rounded-xl p-4 cursor-pointer transition ${
                isExpanded ? "ring-2 ring-fuchsia-400/50 bg-fuchsia-400/10" : "hover:bg-white/5"
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium tabular-nums">
                  <Scale className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate">{p.cnj_number || p.internal_number || "—"}</span>
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground truncate">
                  {[p.area, p.court, p.adverse_party && `vs. ${p.adverse_party}`].filter(Boolean).join(" · ")}
                </div>
              </div>
              <span className={`rounded px-2 py-0.5 text-[10px] shrink-0 ${meta.tone}`}>{meta.label}</span>
            </div>
          );
        })}
      </div>

        {/* COLUNA 2: Painel de Detalhes (40%) */}
        {expandedProcessId && (
          <div className="lg:col-span-1">
            <ProcessDetailPanel
              processId={expandedProcessId}
              onClose={() => setExpandedProcessId(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function TasksTab() {
  const { clientId, tasks, selectedTaskStatus, expandedTaskId, setExpandedTaskId } = useClientContext();

  // Filtrar por status se selecionado
  const filtered = selectedTaskStatus
    ? tasks.filter((t: any) => t.status === selectedTaskStatus)
    : tasks;

  if (filtered.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <NewTaskDialog clientId={clientId} />
        </div>
        <Soon title="Sem tarefas" text="Tarefas vinculadas a este cliente aparecem aqui com status e SLA." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Botão para criar nova tarefa */}
      <div className="flex justify-end">
        <NewTaskDialog clientId={clientId} />
      </div>

      {/* Grid com lista e painel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* COLUNA 1: Lista (60%) */}
        <div className="lg:col-span-2 space-y-2">
        {filtered.map((t: any) => {
          const sm = TASK_STATUS_META[t.status as TaskStatus];
          const pm = PRIORITY_META[t.priority as TaskPriority];
          const sla = slaState(t.due_at, t.status as TaskStatus);
          const isExpanded = expandedTaskId === t.id;

          return (
            <div
              key={t.id}
              onClick={() => setExpandedTaskId(t.id)}
              className={`glass flex items-start justify-between gap-3 rounded-xl p-4 cursor-pointer transition ${
                isExpanded ? "ring-2 ring-indigo-400/50 bg-indigo-400/10" : "hover:bg-white/5"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{t.title}</div>
                <div className="mt-1 flex flex-wrap gap-2 text-[10px]">
                  <span className={`rounded px-1.5 py-0.5 ${sm.tone}`}>{sm.label}</span>
                  <span className={`rounded px-1.5 py-0.5 ${pm.tone}`}>{pm.label}</span>
                  {sla && (
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${
                        sla.breached ? "bg-red-500/20 text-red-200" : "bg-amber-500/15 text-amber-200"
                      }`}
                    >
                      <AlarmClock className="h-2.5 w-2.5" />
                      {sla.label}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

        {/* COLUNA 2: Painel de Detalhes (40%) */}
        {expandedTaskId && (
          <div className="lg:col-span-1">
            <TaskDetailPanel
              taskId={expandedTaskId}
              onClose={() => setExpandedTaskId(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function EventsTab() {
  const { clientId, events, expandedEventId, setExpandedEventId } = useClientContext();

  if (events.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <NewEventDialog clientId={clientId} />
        </div>
        <Soon title="Sem compromissos" text="Audiências, prazos e reuniões deste cliente aparecem aqui." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Botão para criar novo evento */}
      <div className="flex justify-end">
        <NewEventDialog clientId={clientId} />
      </div>

      {/* Grid com lista e painel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* COLUNA 1: Lista (60%) */}
        <div className="lg:col-span-2 space-y-2">
          {events.map((e: any) => {
            const meta = EVENT_TYPE_META[e.type as EventType];
            const isExpanded = expandedEventId === e.id;

            return (
              <div
                key={e.id}
                onClick={() => setExpandedEventId(e.id)}
                className={`rounded-xl border p-3 cursor-pointer transition ${meta.tone} ${
                  isExpanded ? "ring-2 ring-cyan-400/50 bg-opacity-20" : "hover:opacity-80"
                }`}
              >
                <div className="text-[9px] uppercase tracking-wider opacity-80">{meta.label}</div>
                <div className="mt-0.5 text-sm font-medium truncate">{e.title}</div>
                <div className="mt-1 text-[11px] opacity-80">
                  {new Date(e.starts_at).toLocaleString("pt-BR")} {e.location ? `· ${e.location}` : ""}
                </div>
              </div>
            );
          })}
        </div>

        {/* COLUNA 2: Painel de Detalhes (40%) */}
        {expandedEventId && (
          <div className="lg:col-span-1">
            <EventDetailPanel
              eventId={expandedEventId}
              onClose={() => setExpandedEventId(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function ContractsTab() {
  const { clientId, contracts, expandedContractId, setExpandedContractId } = useClientContext();

  if (contracts.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <NewContractDialog clientId={clientId} />
        </div>
        <Soon title="Sem contratos" text="Contratos com honorários, parcelas e histórico aparecem aqui." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Botão para criar novo contrato */}
      <div className="flex justify-end">
        <NewContractDialog clientId={clientId} />
      </div>

      {/* Grid com lista e painel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* COLUNA 1: Lista (60%) */}
        <div className="lg:col-span-2 space-y-2">
          {contracts.map((c: any) => {
            const isExpanded = expandedContractId === c.id;
            const statusColor = c.status === "ativo" ? "from-green-600/20 to-emerald-600/20" : "from-gray-600/20 to-slate-600/20";

            return (
              <div
                key={c.id}
                onClick={() => setExpandedContractId(c.id)}
                className={`rounded-xl border p-3 cursor-pointer transition bg-gradient-to-br ${statusColor} ${
                  isExpanded ? "ring-2 ring-green-400/50 bg-opacity-20" : "hover:opacity-80"
                }`}
              >
                <div className="text-[9px] uppercase tracking-wider opacity-80">{c.status}</div>
                <div className="mt-0.5 text-sm font-medium truncate">{c.title}</div>
                <div className="mt-1 text-[11px] opacity-80">
                  Valor: R$ {(c.total_value || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </div>
              </div>
            );
          })}
        </div>

        {/* COLUNA 2: Painel de Detalhes (40%) */}
        {expandedContractId && (
          <div className="lg:col-span-1">
            <ContractDetailPanel
              contractId={expandedContractId}
              onClose={() => setExpandedContractId(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function NotesTab({ clientId }: { clientId: string }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const { data: notes = [] } = useQuery({
    queryKey: ["client-notes", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_notes").select("*").eq("client_id", clientId).order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem sessão");
      const { error } = await supabase.from("client_notes").insert({
        client_id: clientId, content: text, author_id: u.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setText("");
      toast.success("Nota adicionada");
      qc.invalidateQueries({ queryKey: ["client-notes", clientId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-4">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Adicionar observação interna..."
          className="min-h-20 border-white/10 bg-white/5"
        />
        <div className="mt-3 flex justify-end">
          <Button
            onClick={() => text.trim() && add.mutate()}
            disabled={!text.trim() || add.isPending}
            className="gradient-neon text-white neon-glow hover:brightness-110"
          >
            <Send className="mr-1.5 h-3.5 w-3.5" /> Salvar nota
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {notes.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/5 p-6 text-center text-sm text-muted-foreground">
            Nenhuma nota ainda
          </div>
        )}
        {notes.map((n: any) => (
          <div key={n.id} className="glass rounded-xl p-4">
            <p className="whitespace-pre-wrap text-sm">{n.content}</p>
            <div className="mt-2 text-[10px] uppercase tracking-wider text-muted-foreground">
              {new Date(n.created_at).toLocaleString("pt-BR")}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Soon({ title, text }: { title: string; text: string }) {
  return (
    <div className="glass rounded-2xl p-8 text-center">
      <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full gradient-neon-soft">
        <span className="text-xs neon-text">Em breve</span>
      </div>
      <h3 className="font-display text-base font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">{text}</p>
    </div>
  );
}
