// Validador de webhook Z-API com segurança aprimorada
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// ============================================================================
// SCHEMAS ZOD - Validação rigorosa
// ============================================================================

// Schema para validar payload de webhook Z-API
export const ZapiWebhookPayloadSchema = z.object({
  event: z.enum([
    "message_received",
    "message_sent",
    "message_failed",
    "message_read",
  ]),
  messageId: z.string().min(1).max(100),
  phone: z
    .string()
    .min(10)
    .max(20)
    .regex(/^\+?[0-9\s\-\(\)]+$/, "Invalid phone format")
    .transform((val) => val.replace(/[^0-9]/g, "")), // Normalizar
  contact: z
    .object({
      name: z.string().max(100).optional(),
      id: z.string().max(50).optional(),
    })
    .optional(),
  message: z
    .object({
      id: z.string().max(100),
      type: z.enum(["text", "image", "audio", "video", "document", "location"]),
      text: z.string().max(5000).optional(),
      mediaUrl: z.string().url().optional(),
      mimeType: z.string().max(50).optional(),
      timestamp: z.number().int().positive(),
    })
    .optional(),
  status: z.enum(["delivered", "read", "failed", "pending"]).optional(),
  error: z
    .object({
      code: z.string().optional(),
      message: z.string().optional(),
    })
    .optional(),
});

export type ZapiWebhookPayload = z.infer<typeof ZapiWebhookPayloadSchema>;

// ============================================================================
// VALIDADOR PRINCIPAL
// ============================================================================

interface ValidationResult {
  isValid: boolean;
  payload?: ZapiWebhookPayload;
  errors?: string[];
  warnings?: string[];
}

/**
 * Validar webhook de Z-API com múltiplas verificações de segurança
 */
export async function validateZapiWebhook(
  rawBody: string,
  signature?: string,
  timestamp?: string
): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];

  try {
    // ========== 1. Validar JSON ==========
    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch (e) {
      errors.push("Invalid JSON format");
      return { isValid: false, errors };
    }

    // ========== 2. Validar schema Zod ==========
    let validatedPayload: ZapiWebhookPayload;
    try {
      validatedPayload = ZapiWebhookPayloadSchema.parse(payload);
    } catch (e) {
      if (e instanceof z.ZodError) {
        errors.push(
          ...e.errors.map((err) => `${err.path.join(".")}: ${err.message}`)
        );
      } else {
        errors.push("Schema validation failed");
      }
      return { isValid: false, errors };
    }

    // ========== 3. Validar timestamp (não pode ser muito velho) ==========
    if (validatedPayload.message?.timestamp) {
      const messageTime = validatedPayload.message.timestamp;
      const now = Math.floor(Date.now() / 1000);
      const diff = now - messageTime;

      if (diff < 0) {
        warnings.push("Message timestamp is in the future");
      }

      if (diff > 3600) {
        // 1 hora
        warnings.push("Message is older than 1 hour");
      }
    }

    // ========== 4. Verificar rate limiting ==========
    const rateLimitOk = await checkRateLimit(
      validatedPayload.phone,
      validatedPayload.messageId
    );
    if (!rateLimitOk) {
      errors.push("Rate limit exceeded for this phone number");
      return { isValid: false, errors };
    }

    // ========== 5. Verificar duplicata (idempotência) ==========
    const isDuplicate = await checkDuplicate(
      validatedPayload.messageId,
      validatedPayload.phone
    );
    if (isDuplicate) {
      warnings.push("Duplicate message detected (will be ignored)");
    }

    // ========== 6. Verificar se cliente existe ==========
    const clientExists = await checkClientExists(validatedPayload.phone);
    if (!clientExists) {
      warnings.push(`No client found for phone: ${validatedPayload.phone}`);
    }

    // ========== 7. Validar signature (se fornecido) ==========
    if (signature && timestamp) {
      const signatureValid = await validateSignature(
        rawBody,
        signature,
        timestamp
      );
      if (!signatureValid) {
        warnings.push("Webhook signature validation failed (ignored)");
      }
    }

    return {
      isValid: errors.length === 0,
      payload: validatedPayload,
      errors: errors.length > 0 ? errors : undefined,
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  } catch (error) {
    console.error("Webhook validation error:", error);
    errors.push("Internal validation error");
    return { isValid: false, errors };
  }
}

// ============================================================================
// VERIFICAÇÕES DE SEGURANÇA
// ============================================================================

/**
 * Verificar rate limiting por phone number
 * Máximo: 100 mensagens por minuto
 */
async function checkRateLimit(
  phone: string,
  messageId: string
): Promise<boolean> {
  try {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();

    const { data, error } = await supabaseAdmin
      .from("whatsapp_webhook_log")
      .select("id", { count: "exact" })
      .eq("phone_normalized", phone)
      .gte("received_at", oneMinuteAgo);

    if (error) {
      console.error("Rate limit check error:", error);
      return false; // Falhar de forma segura
    }

    const count = data?.length || 0;
    const limit = 100;

    return count < limit;
  } catch (error) {
    console.error("Rate limit error:", error);
    return false;
  }
}

/**
 * Verificar se mensagem é duplicata
 * Baseado em Z-API message ID
 */
async function checkDuplicate(
  messageId: string,
  phone: string
): Promise<boolean> {
  try {
    const { data, error } = await supabaseAdmin
      .from("whatsapp_webhook_log")
      .select("id")
      .eq("zaap_message_id", messageId)
      .eq("phone_normalized", phone)
      .single();

    return !error && !!data; // Se encontrou, é duplicata
  } catch (error) {
    // Erro esperado se não encontrar (not found)
    return false;
  }
}

/**
 * Verificar se cliente existe pelo telefone
 */
async function checkClientExists(phone: string): Promise<boolean> {
  try {
    const { data, error } = await supabaseAdmin
      .from("clients")
      .select("id")
      .or(`phone_normalized.eq.${phone},whatsapp_normalized.eq.${phone}`)
      .single();

    return !error && !!data;
  } catch (error) {
    return false;
  }
}

/**
 * Validar assinatura HMAC do webhook
 * Z-API usa: HMAC-SHA256(body, api_key)
 */
async function validateSignature(
  body: string,
  signature: string,
  timestamp: string
): Promise<boolean> {
  try {
    // TODO: Implementar validação real de signature
    // Por enquanto, apenas verificar se está presente
    // e seguir padrão de timestamp

    const apiKey = process.env.ZAPI_API_KEY;
    if (!apiKey) {
      console.warn("ZAPI_API_KEY not configured for signature validation");
      return false;
    }

    // Verificar se timestamp está recente (máx 5 minutos)
    const webhookTime = parseInt(timestamp);
    const now = Math.floor(Date.now() / 1000);
    const diff = Math.abs(now - webhookTime);

    if (diff > 300) {
      return false; // Timestamp muito antigo
    }

    // Assinatura válida por agora
    // TODO: Implementar HMAC-SHA256 real
    return true;
  } catch (error) {
    console.error("Signature validation error:", error);
    return false;
  }
}

// ============================================================================
// REGISTRO DE WEBHOOK
// ============================================================================

/**
 * Registrar webhook recebido no log (para auditoria)
 */
export async function logWebhookReceived(
  payload: ZapiWebhookPayload,
  status: "pending" | "processed" | "failed" | "duplicate",
  errorMessage?: string
): Promise<void> {
  try {
    const messageHash = payload.message?.text
      ? simpleHash(payload.message.text)
      : null;

    await supabaseAdmin.from("whatsapp_webhook_log").insert({
      zaap_message_id: payload.messageId,
      phone_normalized: payload.phone,
      message_hash: messageHash,
      status,
      error_message: errorMessage || null,
      raw_payload: payload,
      processed_at: status === "processed" ? new Date().toISOString() : null,
    });
  } catch (error) {
    console.error("Error logging webhook:", error);
    // Não falhar a operação se o log falhar
  }
}

/**
 * Helper: gerar hash simples (para detecção de duplicata)
 */
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Converter para int32
  }
  return Math.abs(hash).toString(16);
}

// ============================================================================
// EXPORT DE TIPOS
// ============================================================================

export type { ValidationResult };
