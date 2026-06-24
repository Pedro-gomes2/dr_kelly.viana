import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Send, MessageCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { sendWhatsAppText } from "@/lib/whatsapp.functions";

interface Props {
  clientId?: string | null;
  defaultPhone?: string | null;
  clientName?: string | null;
}

export function WhatsAppPanel({ clientId, defaultPhone, clientName }: Props) {
  const qc = useQueryClient();
  const [phone, setPhone] = useState(defaultPhone ?? "");
  const [text, setText] = useState("");
  const send = useServerFn(sendWhatsAppText);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["wa-messages", clientId ?? phone],
    queryFn: async () => {
      let q = supabase
        .from("whatsapp_messages")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(200);
      if (clientId) q = q.eq("client_id", clientId);
      else if (phone) q = q.eq("phone", phone.replace(/\D+/g, ""));
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 15000,
  });

  const mutation = useMutation({
    mutationFn: async () => {
      await send({ data: { phone, message: text, clientId: clientId ?? null } });
    },
    onSuccess: () => {
      setText("");
      toast.success("Mensagem enviada");
      qc.invalidateQueries({ queryKey: ["wa-messages", clientId ?? phone] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-3 flex items-center gap-2 text-sm">
        <MessageCircle className="h-4 w-4 text-emerald-400" />
        <span className="font-medium">WhatsApp{clientName ? ` · ${clientName}` : ""}</span>
        <span className="ml-auto text-[10px] uppercase tracking-wider text-muted-foreground">
          Z-API
        </span>
      </div>

      {!clientId && (
        <Input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Telefone com DDD (ex 11999998888)"
          className="mb-3 border-white/10 bg-white/5"
        />
      )}

      <div className="mb-3 max-h-[420px] min-h-[200px] space-y-2 overflow-y-auto rounded-xl border border-white/5 bg-black/20 p-3">
        {isLoading && <div className="text-xs text-muted-foreground">Carregando...</div>}
        {!isLoading && messages.length === 0 && (
          <div className="py-10 text-center text-xs text-muted-foreground">
            Nenhuma mensagem ainda. Envie a primeira abaixo.
          </div>
        )}
        {messages.map((m: any) => {
          const out = m.direction === "out";
          return (
            <div key={m.id} className={`flex ${out ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  out
                    ? "bg-emerald-500/15 text-emerald-50"
                    : "bg-white/5 text-foreground"
                }`}
              >
                <div className="whitespace-pre-wrap break-words">{m.body ?? "[mídia]"}</div>
                {m.media_url && (
                  <a
                    href={m.media_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 block text-[10px] underline opacity-70"
                  >
                    Abrir {m.media_type ?? "anexo"}
                  </a>
                )}
                <div className="mt-1 flex items-center gap-2 text-[9px] uppercase tracking-wider opacity-60">
                  <span>{new Date(m.created_at).toLocaleString("pt-BR")}</span>
                  <span>· {m.status}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-end gap-2">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Digite sua mensagem..."
          className="min-h-12 flex-1 border-white/10 bg-white/5"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim() && (clientId || phone)) {
              mutation.mutate();
            }
          }}
        />
        <Button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !text.trim() || !(clientId || phone)}
          className="gradient-neon text-white neon-glow hover:brightness-110"
        >
          {mutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>
      <div className="mt-2 text-[10px] text-muted-foreground">
        Ctrl/⌘ + Enter para enviar
      </div>
    </div>
  );
}
