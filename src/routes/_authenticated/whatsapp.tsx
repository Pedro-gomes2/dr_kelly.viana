import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { WhatsAppPanel } from "@/components/whatsapp-panel";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/whatsapp")({
  head: () => ({ meta: [{ title: "WhatsApp — Escritório Dra. Kelly Viana" }] }),
  component: WhatsAppInbox,
});

function WhatsAppInbox() {
  const [selected, setSelected] = useState<{ phone: string; clientId: string | null; name: string | null } | null>(null);

  const { data: convos = [] } = useQuery({
    queryKey: ["wa-conversations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("whatsapp_messages")
        .select("phone, client_id, body, created_at, direction")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      const map = new Map<string, any>();
      for (const m of data ?? []) {
        const key = m.client_id ?? m.phone;
        if (!map.has(key)) map.set(key, m);
      }
      const list = Array.from(map.values());
      // Hydrate client names
      const clientIds = list.map((c) => c.client_id).filter(Boolean);
      let names: Record<string, string> = {};
      if (clientIds.length) {
        const { data: cs } = await supabase.from("clients").select("id, full_name").in("id", clientIds);
        names = Object.fromEntries((cs ?? []).map((c: any) => [c.id, c.full_name]));
      }
      return list.map((c) => ({ ...c, client_name: c.client_id ? names[c.client_id] ?? null : null }));
    },
    refetchInterval: 20000,
  });

  return (
    <AppShell title="WhatsApp" subtitle="Caixa de entrada unificada via Z-API">
      <div className="grid gap-4 lg:grid-cols-[320px,1fr]">
        <div className="glass max-h-[70vh] overflow-y-auto rounded-2xl p-2">
          {convos.length === 0 && (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Nenhuma conversa ainda
            </div>
          )}
          {convos.map((c: any) => {
            const active =
              (selected?.clientId && selected.clientId === c.client_id) ||
              (!selected?.clientId && selected?.phone === c.phone);
            return (
              <button
                key={c.client_id ?? c.phone}
                onClick={() =>
                  setSelected({ phone: c.phone, clientId: c.client_id, name: c.client_name })
                }
                className={`w-full rounded-xl px-3 py-2 text-left text-sm transition ${
                  active ? "bg-white/10" : "hover:bg-white/5"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="truncate font-medium">
                    {c.client_name ?? c.phone}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                    {new Date(c.created_at).toLocaleDateString("pt-BR")}
                  </span>
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {c.direction === "out" ? "Você: " : ""}
                  {c.body ?? "[mídia]"}
                </div>
                {c.client_id && (
                  <Link
                    to="/clients/$id"
                    params={{ id: c.client_id }}
                    className="mt-1 inline-block text-[10px] text-emerald-300/80 hover:underline"
                  >
                    Abrir 360°
                  </Link>
                )}
              </button>
            );
          })}
        </div>

        <div>
          {selected ? (
            <WhatsAppPanel
              clientId={selected.clientId}
              defaultPhone={selected.phone}
              clientName={selected.name}
            />
          ) : (
            <div className="glass grid h-full place-items-center rounded-2xl p-10 text-center">
              <div>
                <MessageCircle className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
                <div className="text-sm">Selecione uma conversa ou envie a primeira mensagem pelo Cliente 360°.</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
