import { describe, expect, it } from "vitest";
import vectors from "../../../spec/golden-vectors.json";
import { addMonths, netBalances, toMinor, type Entry } from "../src/index.js";

const TODAY = "2026-12-14"; // datas 2020 são passadas e 2099 futuras nos vetores

/** Traduz um lançamento do app antigo (valores decimais, pessoas a/b) para o formato do núcleo novo. */
function fromLegacy(it: any): Entry {
  const other = it.paidBy === "a" ? "b" : "a";
  if (it.type === "settle") {
    return { id: it.id, kind: "settle", from: it.paidBy, to: other, amountMinor: toMinor(it.amount), rate: it.rate, date: it.date, deleted: it.deleted };
  }
  const s = it.split;
  const both = ["a", "b"];
  const split =
    s.mode === "equal" ? { mode: "equal" as const, among: both }
    : s.mode === "percent" ? { mode: "percent" as const, percents: { a: s.a, b: s.b } }
    : s.mode === "exact" ? { mode: "exact" as const, amounts: { a: toMinor(s.a), b: toMinor(s.b) } }
    : { mode: "full" as const, payer: it.paidBy, among: both };
  return { id: it.id, kind: "expense", paidBy: it.paidBy, amountMinor: toMinor(it.amount), rate: it.rate, split, date: it.date, deleted: it.deleted };
}

/** Saldo na convenção antiga: positivo = B deve a A. */
const legacyBalance = (entries: Entry[]) => (netBalances(entries, TODAY)["a"] ?? 0) / 100;

// Os dois casos de arredondamento mudam DE PROPÓSITO no app novo (ver spec/regras-do-app-atual.md, seção 8).
const CHANGED_ON_PURPOSE: Record<string, number> = {
  arredondamento_um_centavo: 50.0, // 100,01 → 5001 + 5000 centavos; B deve 50,00 (o app antigo mostrava 50,01)
  arredondamento_acumulado: 15.0, // 3 × 10,01: B deve 3 × 5,00 (o app antigo mostrava 15,02)
};

describe("golden vectors do app antigo", () => {
  for (const sc of vectors.scenarios as any[]) {
    it(sc.name, () => {
      const entries = sc.items.map(fromLegacy);
      const got = legacyBalance(entries);
      const want = sc.name in CHANGED_ON_PURPOSE ? CHANGED_ON_PURPOSE[sc.name]! : sc.legacy.balance;
      expect(got).toBeCloseTo(want, 10);
      // o saldo de todos os membros sempre soma zero
      const sum = Object.values(netBalances(entries, TODAY)).reduce((a, b) => a + b, 0);
      expect(sum).toBe(0);
    });
  }

  it("os cenários conferidos à mão continuam batendo", () => {
    for (const sc of vectors.scenarios as any[]) {
      if (sc.expected_balance_by_hand === null) continue;
      expect(legacyBalance(sc.items.map(fromLegacy))).toBeCloseTo(sc.expected_balance_by_hand, 10);
    }
  });
});

describe("addMonths (mesmos casos do app antigo)", () => {
  for (const c of vectors.add_months as any[]) {
    it(`${c.date} + ${c.months} = ${c.result}`, () => expect(addMonths(c.date, c.months)).toBe(c.result));
  }
});
