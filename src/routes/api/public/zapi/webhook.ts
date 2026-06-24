import { createFileRoute } from "@tanstack/react-router";

// Z-API webhook receiver. Configure your Z-API instance "On message received"
// webhook to POST to this URL.
export const Route = createFileRoute("/api/public/zapi/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        let payload: any = null;
        try { payload = await request.json(); } catch { /* ignore */ }
        if (!payload) return new Response("ok");

        // Try to extract phone/text from common Z-API webhook shapes.
        const phone: string = String(
          payload.phone ?? payload.from ?? payload.sender ?? payload?.message?.phone ?? "",
        ).replace(/\D+/g, "");
        const direction = payload.fromMe ? "out" : "in";
        const body: string | null =
          payload?.text?.message ??
          payload?.message?.text ??
          payload?.body ??
          payload?.text ??
          null;
        const mediaUrl: string | null =
          payload?.image?.imageUrl ??
          payload?.audio?.audioUrl ??
          payload?.document?.documentUrl ??
          payload?.video?.videoUrl ??
          null;
        const mediaType: string | null =
          payload?.image ? "image" :
          payload?.audio ? "audio" :
          payload?.document ? "document" :
          payload?.video ? "video" : null;

        const externalId: string | null =
          payload.messageId ?? payload.id ?? payload?.message?.id ?? null;

        // Best-effort link to existing client by last 8 digits of phone.
        let clientId: string | null = null;
        if (phone) {
          const tail = phone.slice(-8);
          const { data: c } = await supabaseAdmin
            .from("clients")
            .select("id, phone, whatsapp")
            .or(`phone.ilike.%${tail}%,whatsapp.ilike.%${tail}%`)
            .limit(1)
            .maybeSingle();
          clientId = c?.id ?? null;
        }

        const { error } = await supabaseAdmin.from("whatsapp_messages").insert({
          client_id: clientId,
          phone: phone || "unknown",
          direction,
          status: direction === "in" ? "received" : "sent",
          body,
          media_url: mediaUrl,
          media_type: mediaType,
          external_id: externalId,
          raw: payload,
        });
        if (error) console.error("zapi webhook insert", error);

        return Response.json({ ok: true });
      },
    },
  },
});
