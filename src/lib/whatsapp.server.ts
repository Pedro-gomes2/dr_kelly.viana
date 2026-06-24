// Server-only Z-API helpers (never import from client/route modules at module scope).

const Z_BASE = "https://api.z-api.io";

function creds() {
  const instance = process.env.ZAPI_INSTANCE_ID;
  const token = process.env.ZAPI_TOKEN;
  if (!instance || !token) {
    throw new Error("Z-API não configurada: defina ZAPI_INSTANCE_ID e ZAPI_TOKEN.");
  }
  return { instance, token, clientToken: process.env.ZAPI_CLIENT_TOKEN ?? "" };
}

export function normalizePhone(input: string) {
  const digits = (input ?? "").replace(/\D+/g, "");
  if (!digits) throw new Error("Telefone inválido");
  // Brazil default: prepend 55 if missing
  if (digits.length <= 11) return "55" + digits;
  return digits;
}

export async function zapiSendText(phone: string, message: string) {
  const { instance, token, clientToken } = creds();
  const url = `${Z_BASE}/instances/${instance}/token/${token}/send-text`;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (clientToken) headers["Client-Token"] = clientToken;

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ phone, message }),
  });
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  if (!res.ok) {
    throw new Error(`Z-API ${res.status}: ${json?.error ?? json?.message ?? text}`);
  }
  return json ?? {};
}
