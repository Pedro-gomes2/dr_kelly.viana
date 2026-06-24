import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const sendSchema = z.object({
  phone: z.string().min(8).max(20),
  message: z.string().min(1).max(4000),
  clientId: z.string().uuid().optional().nullable(),
});

export const sendWhatsAppText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => sendSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { zapiSendText, normalizePhone } = await import("./whatsapp.server");
    const phone = normalizePhone(data.phone);

    let result: any = null;
    let error: string | null = null;
    try {
      result = await zapiSendText(phone, data.message);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }

    const { error: insertErr } = await context.supabase.from("whatsapp_messages").insert({
      client_id: data.clientId ?? null,
      phone,
      direction: "out",
      status: error ? "failed" : "sent",
      body: data.message,
      external_id: result?.messageId ?? null,
      zaap_id: result?.zaapId ?? null,
      raw: result ?? null,
      author_id: context.userId,
      error,
    });
    if (insertErr) console.error("whatsapp log insert", insertErr);

    if (error) throw new Error(error);
    return { ok: true, result };
  });
