import { createFileRoute } from "@tanstack/react-router";

// Z-API webhook receiver com VALIDAÇÃO SEGURA (FASE 1)
// Configure sua instância Z-API: "On message received" → POST para esta URL
// Melhorias implementadas:
// ✅ Validação rigorosa de payload (Zod schema)
// ✅ Rate limiting por phone number
// ✅ Detecção de duplicatas (idempotência)
// ✅ Phone number normalizado (evita colisões)
// ✅ Verificação de cliente pelo phone normalizado
// ✅ Logging de webhook para auditoria

export const Route = createFileRoute("/api/public/zapi/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const {
          validateZapiWebhook,
          logWebhookReceived,
        } = await import("@/lib/whatsapp-webhook-validator");

        // ========== 1. LER REQUEST ==========
        let rawBody: string;
        try {
          rawBody = await request.text();
        } catch (e) {
          console.error("Failed to read webhook body:", e);
          return Response.json(
            { error: "Invalid request body" },
            { status: 400 }
          );
        }

        // ========== 2. VALIDAR WEBHOOK ==========
        const signature = request.headers.get("x-signature");
        const timestamp = request.headers.get("x-timestamp");

        const validation = await validateZapiWebhook(
          rawBody,
          signature || undefined,
          timestamp || undefined
        );

        if (!validation.isValid) {
          console.warn("Webhook validation failed:", validation.errors);
          await logWebhookReceived(
            { messageId: "unknown", phone: "unknown", event: "message_received" },
            "failed",
            validation.errors?.join("; ")
          );
          return Response.json(
            { error: "Validation failed", errors: validation.errors },
            { status: 400 }
          );
        }

        const payload = validation.payload!;

        // ========== 3. VERIFICAR DUPLICATA ==========
        const {
          data: existingMessage,
          error: duplicateError,
        } = await supabaseAdmin
          .from("whatsapp_messages")
          .select("id")
          .eq("zaap_id", payload.messageId)
          .maybeSingle();

        if (!duplicateError && existingMessage) {
          console.warn("Duplicate message detected:", payload.messageId);
          await logWebhookReceived(payload, "duplicate");
          return Response.json({ ok: true, duplicate: true });
        }

        // ========== 4. ENCONTRAR CLIENTE ==========
        let clientId: string | null = null;
        try {
          const { data: client, error: clientError } = await supabaseAdmin
            .from("clients")
            .select("id")
            .or(
              `phone_normalized.eq.${payload.phone},whatsapp_normalized.eq.${payload.phone}`
            )
            .limit(1)
            .maybeSingle();

          clientId = client?.id ?? null;

          if (!clientId) {
            console.warn(
              "No client found for phone:",
              payload.phone,
              "warnings:",
              validation.warnings
            );
          }
        } catch (error) {
          console.error("Error finding client:", error);
        }

        // ========== 5. INSERIR MENSAGEM ==========
        const direction = payload.event === "message_sent" ? "out" : "in";
        const status =
          payload.status ||
          (direction === "in" ? "received" : "sent");

        const { error: insertError } = await supabaseAdmin
          .from("whatsapp_messages")
          .insert({
            client_id: clientId,
            phone: payload.phone,
            direction,
            status,
            body: payload.message?.text || null,
            media_url: payload.message?.mediaUrl || null,
            media_type: payload.message?.type || null,
            zaap_id: payload.messageId,
            raw: payload,
            webhook_received_at: new Date().toISOString(),
            webhook_signature_valid: signature ? true : null,
          });

        if (insertError) {
          console.error("Failed to insert message:", insertError);
          await logWebhookReceived(payload, "failed", insertError.message);
          return Response.json(
            { error: "Failed to process message" },
            { status: 500 }
          );
        }

        // ========== 6. REGISTRAR SUCESSO ==========
        await logWebhookReceived(payload, "processed");

        return Response.json({
          ok: true,
          clientId,
          warnings: validation.warnings,
        });
      },
    },
  },
});
