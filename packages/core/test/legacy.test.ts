import { describe, expect, it } from "vitest";
import { buildLegacyPlan, parseLegacyBackup } from "../src/legacy";

const backup = {
  app: "meio-a-meio", v: 1,
  config: { names: { a: "Eu", b: "Fran" }, base: "BRL", categories: [{ id: "mercado", name: "Mercado", emoji: "🛒" }, { id: "casa", name: "Casa", emoji: "🏠" }] },
  items: {
    e1: { id: "e1", type: "expense", desc: "Mercado", amount: 127.35, currency: "BRL", rate: 1, category: "mercado", paidBy: "a", split: { mode: "equal" }, date: "2026-11-02", createdAt: 100 },
    e2: { id: "e2", type: "expense", desc: "Airbnb", amount: 100, currency: "USD", rate: 5.4321, category: "casa", paidBy: "b", split: { mode: "percent", a: 70, b: 30 }, date: "2026-11-05", createdAt: 50 },
    s1: { id: "s1", type: "expense", desc: "Sofá", amount: 300, currency: "BRL", rate: 1, paidBy: "a", split: { mode: "exact", a: 100, b: 200 }, date: "2026-11-10", series: { id: "S", i: 1, n: 2 }, createdAt: 200 },
    s2: { id: "s2", type: "expense", desc: "Sofá", amount: 300, currency: "BRL", rate: 1, paidBy: "a", split: { mode: "exact", a: 100, b: 200 }, date: "2026-12-10", series: { id: "S", i: 2, n: 2 }, createdAt: 201 },
    x1: { id: "x1", type: "expense", desc: "Apagada", amount: 10, currency: "BRL", paidBy: "a", date: "2026-11-01", deleted: true },
    a1: { id: "a1", type: "settle", desc: "Acerto", amount: 50, currency: "BRL", rate: 1, paidBy: "b", date: "2026-11-20", createdAt: 300 },
    bad: { id: "bad", type: "expense", desc: "Zero", amount: 0, currency: "BRL", paidBy: "a", date: "2026-11-01" },
  },
};

describe("importação do Meio a Meio", () => {
  it("rejeita arquivos que não são backup", () => {
    expect(parseLegacyBackup("não é json").ok).toBe(false);
    expect(parseLegacyBackup('{"app":"outro","items":{}}').ok).toBe(false);
  });
  it("converte despesas, parcelas e acertos na ordem de criação", () => {
    const p = parseLegacyBackup(JSON.stringify(backup));
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    const plan = buildLegacyPlan(p.backup);
    expect(plan.summary).toMatchObject({ expenses: 4, installmentSeries: 1, settlements: 1, deletedSkipped: 1, invalidSkipped: 1, currencies: ["BRL", "USD"] });
    expect(plan.events.map((e) => e.kind === "expense" ? e.description : "Acerto")).toEqual(["Airbnb", "Mercado", "Sofá", "Acerto"]);
    const mercado = plan.events[1]!;
    if (mercado.kind !== "expense") throw new Error();
    expect(mercado.rows[0]).toEqual({ amount_minor: 12735, amount_base_minor: 12735, spent_on: "2026-11-02", weights: [1, 1] });
    const air = plan.events[0]!;
    if (air.kind !== "expense") throw new Error();
    expect(air.rows[0]!.amount_base_minor).toBe(54321);
    expect(air.rateScaled).toBe(5432100);
    expect(air.rows[0]!.weights).toEqual([70, 30]);
    const sofa = plan.events[2]!;
    if (sofa.kind !== "expense") throw new Error();
    expect(sofa.rows.length).toBe(2);
    expect(sofa.rows[0]!.weights).toEqual([10000, 20000]);
    const ac = plan.events[3]!;
    if (ac.kind !== "settle") throw new Error();
    expect(ac.from).toBe("b"); expect(ac.to).toBe("a"); expect(ac.amount_minor).toBe(5000);
    expect(plan.invalid).toEqual([{ desc: "Zero", date: "2026-11-01", amount: 0, reason: "valor" }]);
    expect(plan.categories.map((c) => c.name).sort()).toEqual(["Casa", "Mercado"]);
  });
});
