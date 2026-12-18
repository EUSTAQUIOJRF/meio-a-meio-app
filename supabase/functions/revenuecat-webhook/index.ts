// Edge Function: recebe os avisos do RevenueCat e atualiza o plano do usuário.
// Deploy: sem verificação de JWT (o RevenueCat não envia JWT do Supabase; a segurança é o cabeçalho Authorization).
// Segredo necessário: REVENUECAT_WEBHOOK_AUTH (mesmo valor colocado no cabeçalho Authorization do webhook no RevenueCat).
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem automaticamente dentro das Edge Functions.

const ENTITLEMENT = "premium";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTIVATE = new Set([
  "INITIAL_PURCHASE", "RENEWAL", "UNCANCELLATION", "PRODUCT_CHANGE", "NON_RENEWING_PURCHASE",
  "SUBSCRIPTION_EXTENDED", "TEMPORARY_ENTITLEMENT_GRANT", "REFUND_REVERSED",
]);

export type Decision =
  | { action: "set"; userId: string; active: boolean; expiresAt: string | null; eventMs: number; source: string }
  | { action: "ignore"; reason: string };

// Decide o que fazer com um aviso. Pura (sem rede), por isso é testada à parte.
// deno-lint-ignore no-explicit-any
export function decide(body: any, nowMs: number = Date.now()): Decision {
  const ev = body?.event;
  if (!ev || typeof ev.type !== "string") return { action: "ignore", reason: "sem evento" };
  const type: string = ev.type;
  const ids: string[] = Array.isArray(ev.entitlement_ids) ? ev.entitlement_ids : ev.entitlement_id ? [ev.entitlement_id] : [];
  if (ids.length > 0 && !ids.includes(ENTITLEMENT)) return { action: "ignore", reason: "outro entitlement" };

  const candidates: string[] = [ev.app_user_id, ...(Array.isArray(ev.aliases) ? ev.aliases : [])].filter((x) => typeof x === "string");
  const userId = candidates.find((x) => UUID.test(x));
  if (!userId) return { action: "ignore", reason: "sem usuário válido" };
  const eventMs = Number(ev.event_timestamp_ms);
  if (!Number.isFinite(eventMs)) return { action: "ignore", reason: "sem data do evento" };
  const expMs = ev.expiration_at_ms == null ? null : Number(ev.expiration_at_ms);
  const source = `revenuecat:${String(ev.store ?? "").toLowerCase()}${ev.environment === "SANDBOX" ? ":sandbox" : ""}`;
  const iso = (ms: number | null) => (ms == null ? null : new Date(ms).toISOString());

  if (ACTIVATE.has(type)) {
    const active = expMs == null || expMs > nowMs;
    return { action: "set", userId: userId.toLowerCase(), active, expiresAt: iso(expMs), eventMs, source };
  }
  if (type === "EXPIRATION") {
    return { action: "set", userId: userId.toLowerCase(), active: false, expiresAt: iso(expMs ?? nowMs), eventMs, source };
  }
  // Cancelamento comum: o acesso vale até o fim do período (vem um EXPIRATION depois). Reembolso: encerra já.
  if (type === "CANCELLATION" && ev.cancel_reason === "CUSTOMER_SUPPORT") {
    return { action: "set", userId: userId.toLowerCase(), active: false, expiresAt: iso(nowMs), eventMs, source };
  }
  return { action: "ignore", reason: `tipo ${type} não muda o plano` };
}

function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// deno-lint-ignore no-explicit-any
const D = (globalThis as any).Deno;
if (D) {
  D.serve(async (req: Request) => {
    if (req.method !== "POST") return new Response("método não permitido", { status: 405 });
    const secret = D.env.get("REVENUECAT_WEBHOOK_AUTH") ?? "";
    const got = req.headers.get("authorization") ?? "";
    if (!secret || !sameSecret(got, secret)) return new Response("não autorizado", { status: 401 });
    // deno-lint-ignore no-explicit-any
    let body: any;
    try { body = await req.json(); } catch { return new Response("json inválido", { status: 400 }); }
    const d = decide(body);
    if (d.action === "ignore") return new Response(JSON.stringify({ ok: true, ignored: d.reason }), { status: 200 });
    const res = await fetch(`${D.env.get("SUPABASE_URL")}/rest/v1/rpc/apply_rc_event`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: D.env.get("SUPABASE_SERVICE_ROLE_KEY"),
        authorization: `Bearer ${D.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      },
      body: JSON.stringify({ p_user: d.userId, p_active: d.active, p_expires: d.expiresAt, p_event_ms: d.eventMs, p_source: d.source }),
    });
    // 5xx faz o RevenueCat tentar de novo; usuário desconhecido não deve gerar nova tentativa
    if (!res.ok) return new Response("erro ao gravar", { status: 500 });
    return new Response(JSON.stringify({ ok: true, result: await res.json() }), { status: 200 });
  });
}
