import { describe, expect, it } from "vitest";
import { decide } from "../../../supabase/functions/revenuecat-webhook/index";

const U = "123e4567-e89b-12d3-a456-426614174000";
const NOW = Date.UTC(2026, 11, 18);
const ev = (o: Record<string, unknown>) => ({ api_version: "1.0", event: { app_user_id: U, entitlement_ids: ["premium"], event_timestamp_ms: NOW, store: "APP_STORE", environment: "PRODUCTION", ...o } });

describe("webhook RevenueCat: decide", () => {
  it("compra ativa o premium até a expiração", () => {
    const d = decide(ev({ type: "INITIAL_PURCHASE", expiration_at_ms: NOW + 86400000 }), NOW);
    expect(d).toMatchObject({ action: "set", userId: U, active: true, source: "revenuecat:app_store" });
    expect((d as any).expiresAt).toBe(new Date(NOW + 86400000).toISOString());
  });
  it("renovação com expiração no passado não ativa", () => {
    expect(decide(ev({ type: "RENEWAL", expiration_at_ms: NOW - 1000 }), NOW)).toMatchObject({ action: "set", active: false });
  });
  it("cancelamento comum não muda nada (acesso até o fim do período)", () => {
    expect(decide(ev({ type: "CANCELLATION", cancel_reason: "UNSUBSCRIBE", expiration_at_ms: NOW + 1000 }), NOW).action).toBe("ignore");
  });
  it("reembolso encerra na hora", () => {
    expect(decide(ev({ type: "CANCELLATION", cancel_reason: "CUSTOMER_SUPPORT" }), NOW)).toMatchObject({ action: "set", active: false });
  });
  it("expiração desativa", () => {
    expect(decide(ev({ type: "EXPIRATION", expiration_at_ms: NOW - 5 }), NOW)).toMatchObject({ action: "set", active: false });
  });
  it("problema de cobrança, teste e transferência são ignorados", () => {
    for (const type of ["BILLING_ISSUE", "TEST", "TRANSFER"]) expect(decide(ev({ type }), NOW).action).toBe("ignore");
  });
  it("outro entitlement é ignorado", () => {
    expect(decide(ev({ type: "INITIAL_PURCHASE", entitlement_ids: ["outro"], expiration_at_ms: NOW + 1 }), NOW).action).toBe("ignore");
  });
  it("usuário anônimo é ignorado; usa alias válido se houver", () => {
    expect(decide(ev({ type: "RENEWAL", app_user_id: "$RCAnonymousID:abc", expiration_at_ms: NOW + 1 }), NOW).action).toBe("ignore");
    expect(decide(ev({ type: "RENEWAL", app_user_id: "$RCAnonymousID:abc", aliases: ["$RCAnonymousID:abc", U], expiration_at_ms: NOW + 1 }), NOW)).toMatchObject({ action: "set", userId: U });
  });
  it("sandbox é marcado na origem", () => {
    expect((decide(ev({ type: "INITIAL_PURCHASE", environment: "SANDBOX", expiration_at_ms: NOW + 1 }), NOW) as any).source).toBe("revenuecat:app_store:sandbox");
  });
  it("corpo inválido é ignorado", () => {
    expect(decide({}, NOW).action).toBe("ignore");
    expect(decide(null, NOW).action).toBe("ignore");
  });
});
