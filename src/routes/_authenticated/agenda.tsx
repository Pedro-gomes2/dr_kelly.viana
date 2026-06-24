import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Clock, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { EVENT_TYPE_META, type EventType } from "@/lib/operational";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({ meta: [{ title: "Agenda — Escritório Dra. Kelly Viana" }] }),
  component: AgendaPage,
});

type Event = {
  id: string; title: string; description: string | null;
  type: EventType; starts_at: string; ends_at: string; all_day: boolean;
  location: string | null; client_id: string | null; process_id: string | null;
};

function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Mon=0
  x.setDate(x.getDate() - day);
  x.setHours(0, 0, 0, 0);
  return x;
}

function AgendaPage() {
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(anchor); d.setDate(d.getDate() + i); return d;
  }), [anchor]);
  const rangeStart = anchor;
  const rangeEnd = new Date(anchor); rangeEnd.setDate(rangeEnd.getDate() + 7);

  const { data: events = [] } = useQuery<Event[]>({
    queryKey: ["events", anchor.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events").select("*").eq("is_deleted", false)
        .gte("starts_at", rangeStart.toISOString()).lt("starts_at", rangeEnd.toISOString())
        .order("starts_at");
      if (error) throw error;
      return (data ?? []) as Event[];
    },
  });

  const byDay = useMemo(() => {
    const m = new Map<string, Event[]>();
    for (const e of events) {
      const k = new Date(e.starts_at).toDateString();
      const arr = m.get(k) ?? [];
      arr.push(e); m.set(k, arr);
    }
    return m;
  }, [events]);

  const shift = (delta: number) => {
    const x = new Date(anchor); x.setDate(x.getDate() + delta * 7); setAnchor(x);
  };

  return (
    <AppShell
      title="Agenda"
      subtitle="Visão semanal · audiências, prazos, reuniões e time blocks"
      actions={
        <div className="flex items-center gap-2">
          <div className="glass flex items-center rounded-lg border border-white/5">
            <button onClick={() => shift(-1)} className="p-2 text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => setAnchor(startOfWeek(new Date()))} className="px-2 text-xs text-muted-foreground hover:text-foreground">Hoje</button>
            <button onClick={() => shift(1)} className="p-2 text-muted-foreground hover:text-foreground"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <NewEventDialog />
        </div>
      }
    >
      <div className="mb-3 text-xs text-muted-foreground">
        {rangeStart.toLocaleDateString("pt-BR")} — {new Date(rangeEnd.getTime() - 1).toLocaleDateString("pt-BR")}
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
        {days.map((d) => {
          const items = byDay.get(d.toDateString()) ?? [];
          const isToday = d.toDateString() === new Date().toDateString();
          return (
            <div key={d.toISOString()} className={`glass flex min-h-[40vh] flex-col rounded-2xl p-3 ${isToday ? "ring-1 ring-fuchsia-400/40" : ""}`}>
              <div className="mb-2 flex items-baseline justify-between">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {d.toLocaleDateString("pt-BR", { weekday: "short" })}
                </div>
                <div className={`font-display text-lg font-semibold ${isToday ? "neon-text" : ""}`}>{d.getDate()}</div>
              </div>
              <div className="space-y-2">
                {items.length === 0 && (
                  <div className="rounded-lg border border-dashed border-white/5 p-3 text-center text-[10px] text-muted-foreground">livre</div>
                )}
                {items.map((e) => <EventCard key={e.id} ev={e} />)}
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}

function EventCard({ ev }: { ev: Event }) {
  const meta = EVENT_TYPE_META[ev.type];
  const start = new Date(ev.starts_at);
  const end = new Date(ev.ends_at);
  return (
    <motion.div layout className={`rounded-xl border bg-gradient-to-br p-2.5 ${meta.tone}`}>
      <div className="text-[9px] uppercase tracking-wider opacity-80">{meta.label}</div>
      <div className="mt-0.5 text-xs font-medium leading-tight">{ev.title}</div>
      <div className="mt-1 flex items-center gap-1 text-[10px] opacity-80">
        <Clock className="h-3 w-3" />
        {ev.all_day ? "Dia inteiro" : `${start.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} – ${end.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`}
      </div>
      {ev.location && <div className="mt-0.5 flex items-center gap-1 text-[10px] opacity-70"><MapPin className="h-3 w-3" />{ev.location}</div>}
    </motion.div>
  );
}

function NewEventDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0).toISOString().slice(0, 16);
  const defaultEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 2, 0).toISOString().slice(0, 16);
  const [form, setForm] = useState({
    title: "", description: "", type: "reuniao" as EventType,
    starts_at: defaultStart, ends_at: defaultEnd, location: "", all_day: false,
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem sessão");
      if (new Date(form.ends_at) <= new Date(form.starts_at)) throw new Error("Fim precisa ser após o início");
      const { error } = await supabase.from("events").insert({
        title: form.title,
        description: form.description || null,
        type: form.type,
        starts_at: new Date(form.starts_at).toISOString(),
        ends_at: new Date(form.ends_at).toISOString(),
        location: form.location || null,
        all_day: form.all_day,
        owner_id: u.user.id,
        created_by: u.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Evento criado");
      qc.invalidateQueries({ queryKey: ["events"] });
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-neon text-white neon-glow hover:brightness-110">
          <Plus className="mr-1.5 h-4 w-4" /> Novo evento
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong border-white/10 sm:max-w-lg">
        <DialogHeader><DialogTitle className="font-display"><span className="neon-text">Novo compromisso</span></DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); if (!form.title.trim()) return toast.error("Título obrigatório"); create.mutate(); }} className="grid gap-3">
          <Field label="Título *"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tipo">
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as EventType })}>
                <SelectTrigger className="border-white/10 bg-white/5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(EVENT_TYPE_META) as EventType[]).map((k) => (
                    <SelectItem key={k} value={k}>{EVENT_TYPE_META[k].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Local"><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Início"><Input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} className="border-white/10 bg-white/5" /></Field>
            <Field label="Fim"><Input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} className="border-white/10 bg-white/5" /></Field>
          </div>
          <Field label="Descrição"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="border-white/10 bg-white/5 min-h-20" /></Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={create.isPending} className="gradient-neon text-white neon-glow hover:brightness-110">
              {create.isPending ? "Salvando..." : "Agendar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">{label}</Label>{children}</div>;
}
