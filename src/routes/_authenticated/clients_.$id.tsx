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

export const Route = createFileRoute("/_authenticated/clients_/$id")({
  head: () => ({ meta: [{ title: "Cliente 360° — Escritório Dra. Kelly Viana" }] }),
  component: Client360,
});

function Client360() {
  const { id } = Route.useParams();

  const { data: client, isLoading } = useQuery({
    queryKey: ["client", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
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
          <TabsTrigger value="leads"><Scale className="mr-1.5 h-3.5 w-3.5" />Leads</TabsTrigger>
          <TabsTrigger value="whatsapp"><MessageCircle className="mr-1.5 h-3.5 w-3.5" />WhatsApp</TabsTrigger>
          <TabsTrigger value="finance"><Wallet className="mr-1.5 h-3.5 w-3.5" />Financeiro</TabsTrigger>
          <TabsTrigger value="docs"><FileText className="mr-1.5 h-3.5 w-3.5" />Docs</TabsTrigger>
          <TabsTrigger value="notes"><StickyNote className="mr-1.5 h-3.5 w-3.5" />Notas</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4"><OverviewTab client={client} /></TabsContent>
        <TabsContent value="processes" className="mt-4"><ProcessesTab clientId={client.id} /></TabsContent>
        <TabsContent value="tasks" className="mt-4"><TasksTab clientId={client.id} /></TabsContent>
        <TabsContent value="agenda" className="mt-4"><EventsTab clientId={client.id} /></TabsContent>
        <TabsContent value="leads" className="mt-4"><LeadsTab clientId={client.id} /></TabsContent>
        <TabsContent value="whatsapp" className="mt-4">
          <WhatsAppPanel
            clientId={client.id}
            defaultPhone={client.whatsapp ?? client.phone ?? ""}
            clientName={client.full_name}
          />
        </TabsContent>
        <TabsContent value="finance" className="mt-4">
          <Soon title="Fluxo financeiro" text="Contratos, parcelas, recebimentos e régua de cobrança (D-5, D-0, D+5, D+30, D+60)." />
        </TabsContent>
        <TabsContent value="docs" className="mt-4">
          <Soon title="GED — Gestão de documentos" text="RG, CPF, CNIS, PPP, LTCAT, Procurações, Contratos, Laudos com versionamento." />
        </TabsContent>
        <TabsContent value="notes" className="mt-4"><NotesTab clientId={client.id} /></TabsContent>
      </Tabs>
    </AppShell>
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

  return (
    <div className="glass grid gap-x-8 gap-y-3 rounded-2xl p-6 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k as string}>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</div>
          <div className="text-sm">{v as string}</div>
        </div>
      ))}
    </div>
  );
}

function LeadsTab({ clientId }: { clientId: string }) {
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

  if (leads.length === 0) {
    return (
      <Soon
        title="Sem processos vinculados"
        text="Quando este cliente tiver leads ou processos, eles aparecerão aqui com histórico completo de tramitação."
      />
    );
  }

  return (
    <div className="space-y-2">
      {leads.map((l: any) => (
        <div key={l.id} className="glass flex items-center justify-between gap-3 rounded-xl p-4">
          <div>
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
        </div>
      ))}
    </div>
  );
}

function ProcessesTab({ clientId }: { clientId: string }) {
  const { data = [] } = useQuery({
    queryKey: ["client-processes", clientId],
    queryFn: async () => {
      const { data, error } = await supabase.from("processes").select("*").eq("client_id", clientId).eq("is_deleted", false).order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  if (data.length === 0) return <Soon title="Sem processos" text="Cadastre um processo em /processos para vinculá-lo a este cliente." />;
  return (
    <div className="space-y-2">
      {data.map((p: any) => {
        const meta = PROCESS_STATUS_META[p.status as ProcessStatus];
        return (
          <div key={p.id} className="glass flex items-center justify-between gap-3 rounded-xl p-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium tabular-nums">
                <Scale className="h-3.5 w-3.5 text-muted-foreground" />
                {p.cnj_number || p.internal_number || "—"}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {[p.area, p.court, p.adverse_party && `vs. ${p.adverse_party}`].filter(Boolean).join(" · ")}
              </div>
            </div>
            <span className={`rounded px-2 py-0.5 text-[10px] ${meta.tone}`}>{meta.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function TasksTab({ clientId }: { clientId: string }) {
  const { data = [] } = useQuery({
    queryKey: ["client-tasks", clientId],
    queryFn: async () => {
      const { data, error } = await supabase.from("tasks").select("*").eq("client_id", clientId).eq("is_deleted", false).order("due_at", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  if (data.length === 0) return <Soon title="Sem tarefas" text="Tarefas vinculadas a este cliente aparecem aqui com status e SLA." />;
  return (
    <div className="space-y-2">
      {data.map((t: any) => {
        const sm = TASK_STATUS_META[t.status as TaskStatus];
        const pm = PRIORITY_META[t.priority as TaskPriority];
        const sla = slaState(t.due_at, t.status as TaskStatus);
        return (
          <div key={t.id} className="glass flex items-start justify-between gap-3 rounded-xl p-4">
            <div className="min-w-0">
              <div className="text-sm font-medium">{t.title}</div>
              <div className="mt-1 flex flex-wrap gap-2 text-[10px]">
                <span className={`rounded px-1.5 py-0.5 ${sm.tone}`}>{sm.label}</span>
                <span className={`rounded px-1.5 py-0.5 ${pm.tone}`}>{pm.label}</span>
                {sla && (
                  <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${sla.breached ? "bg-red-500/20 text-red-200" : "bg-amber-500/15 text-amber-200"}`}>
                    <AlarmClock className="h-2.5 w-2.5" />{sla.label}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EventsTab({ clientId }: { clientId: string }) {
  const { data = [] } = useQuery({
    queryKey: ["client-events", clientId],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").eq("client_id", clientId).eq("is_deleted", false).order("starts_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  if (data.length === 0) return <Soon title="Sem compromissos" text="Audiências, prazos e reuniões deste cliente aparecem aqui." />;
  return (
    <div className="space-y-2">
      {data.map((e: any) => {
        const meta = EVENT_TYPE_META[e.type as EventType];
        return (
          <div key={e.id} className={`rounded-xl border bg-gradient-to-br p-3 ${meta.tone}`}>
            <div className="text-[9px] uppercase tracking-wider opacity-80">{meta.label}</div>
            <div className="mt-0.5 text-sm font-medium">{e.title}</div>
            <div className="mt-1 text-[11px] opacity-80">
              {new Date(e.starts_at).toLocaleString("pt-BR")} {e.location ? `· ${e.location}` : ""}
            </div>
          </div>
        );
      })}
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
