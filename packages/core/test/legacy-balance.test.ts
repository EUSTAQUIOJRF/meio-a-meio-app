import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { buildLegacyPlan, parseLegacyBackup } from "../src/index";

describe("importação: pagadores diferentes na mesma série", () => {
  const mk = (id: string, i: number, paidBy: "a" | "b", date: string) => ({
    id, type: "expense" as const, desc: "Presente", amount: 217, currency: "BRL", rate: 1, paidBy,
    split: { mode: "equal" }, deleted: false, date, series: { id: "s1", i, n: 2 }, createdAt: i,
  });
  it("separa por pagador", () => {
    const r = parseLegacyBackup(JSON.stringify({ app: "meio-a-meio", v: 1, config: { names: { a: "A", b: "B" }, base: "BRL", categories: [] },
      items: { x: mk("x", 1, "b", "2026-10-23"), y: mk("y", 2, "a", "2026-11-23") } }));
    if (!r.ok) throw new Error(r.error);
    const plan = buildLegacyPlan(r.backup);
    const ex = plan.events.filter((e) => e.kind === "expense") as any[];
    expect(ex.map((e) => e.paidBy).sort()).toEqual(["a", "b"]);
  });
});

describe("saldo do backup real (se existir)", () => {
  it.skipIf(!existsSync("/tmp/bk.json"))("bate com o app antigo: A deve R$ 63,50 a B", () => {
    const r = parseLegacyBackup(readFileSync("/tmp/bk.json", "utf8"));
    if (!r.ok) throw new Error(r.error);
    const plan = buildLegacyPlan(r.backup);
    expect(plan.invalid).toEqual([]);
    let net = 0; // positivo: B deve a A (centavos)
    const today = "2026-12-18";
    for (const e of plan.events) {
      if (e.kind === "settle") { if (e.date <= today) net += e.from === "a" ? e.amount_base_minor : -e.amount_base_minor; continue; }
      for (const row of e.rows) {
        if (row.spent_on > today) continue;
        const [wa, wb] = row.weights, tot = row.amount_base_minor;
        const bShare = (tot * wb) / (wa + wb);
        net += e.paidBy === "a" ? bShare : -(tot - bShare);
      }
    }
    expect(net).toBe(-6350);
  });
});
