import { describe, expect, it } from "vitest";
import { apportion, convertMinor, installmentDates, netBalances, sharesInBase, simplifyDebts, toMinor, type Entry } from "../src/index";

describe("dinheiro", () => {
  it("toMinor arredonda sem erro de ponto flutuante", () => {
    expect(toMinor(1.005)).toBe(101);
    expect(toMinor(100.01)).toBe(10001);
    expect(toMinor(0.1 + 0.2)).toBe(30);
    expect(toMinor(-12.345)).toBe(-1235);
  });
  it("convertMinor", () => {
    expect(convertMinor(5000, 5)).toBe(25000);
    expect(convertMinor(300000, 0.200787)).toBe(60236);
  });
});

describe("apportion (regra do centavo que sobra)", () => {
  it("o centavo que sobra vai para o primeiro da lista", () => {
    expect(apportion(10001, [1, 1])).toEqual([5001, 5000]);
    expect(apportion(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(apportion(100, [1, 1, 1, 1, 1, 1, 1])).toEqual([15, 15, 14, 14, 14, 14, 14]);
  });
  it("nunca perde nem cria centavo (aleatório, 20 mil casos)", () => {
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let k = 0; k < 20000; k++) {
      const n = 1 + Math.floor(rnd() * 7);
      const w: number[] = Array.from({ length: n }, () => Math.floor(rnd() * 1000));
      if (Math.max(...w) === 0) w[0] = 1;
      const total = Math.floor(rnd() * 5_000_000) * (rnd() < 0.1 ? -1 : 1);
      const parts = apportion(total, w);
      expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
      parts.forEach((p, i) => { if (w[i] === 0) expect(p).toBe(0); });
    }
  });
  it("é determinístico", () => {
    expect(apportion(7777, [3, 5, 2])).toEqual(apportion(7777, [3, 5, 2]));
  });
});

describe("grupo com 3 pessoas", () => {
  const e: Entry = { id: "1", kind: "expense", paidBy: "ana", amountMinor: 10000, rate: 1, split: { mode: "equal", among: ["ana", "bia", "caio"] }, date: "2020-01-01" };
  it("divide 100,00 por 3 sem perder centavo", () => {
    expect(sharesInBase(e as any)).toEqual({ ana: 3334, bia: 3333, caio: 3333 });
    expect(netBalances([e], "2026-12-14")).toEqual({ ana: 6666, bia: -3333, caio: -3333 });
  });
  it("menos transferências", () => {
    const net = { ana: 6666, bia: -3333, caio: -3333 };
    expect(simplifyDebts(net)).toEqual([
      { from: "bia", to: "ana", amountMinor: 3333 },
      { from: "caio", to: "ana", amountMinor: 3333 },
    ]);
    // cadeia: A deve a B, B deve a C => A paga C direto
    expect(simplifyDebts({ a: -100, b: 0, c: 100 })).toEqual([{ from: "a", to: "c", amountMinor: 100 }]);
  });
  it("percentuais que não fecham 100 são recusados", () => {
    expect(() => sharesInBase({ ...e, split: { mode: "percent", percents: { ana: 50, bia: 40 } } } as any)).toThrow();
  });
});

describe("parcelas", () => {
  it("12x a partir de 31/01 respeita o fim do mês", () => {
    const d = installmentDates("2026-01-31", 4);
    expect(d).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });
  it("limites", () => {
    expect(() => installmentDates("2026-01-01", 0)).toThrow();
    expect(() => installmentDates("2026-01-01", 61)).toThrow();
  });
});

describe("simplifyDebts: menos transferências", () => {
  it("separa grupos de soma zero (3 pagamentos em vez de 4)", () => {
    const net = { a: 600, b: -400, c: -200, d: 500, e: -500 };
    const out = simplifyDebts(net);
    expect(out.length).toBe(3);
    const bal: Record<string, number> = { ...net };
    for (const t of out) { bal[t.from]! += t.amountMinor; bal[t.to]! -= t.amountMinor; }
    expect(Object.values(bal).every((v) => v === 0)).toBe(true);
  });
  it("optimize=false usa o método guloso (mais pagamentos)", () => {
    const net = { a: 600, b: -400, c: -200, d: 500, e: -500 };
    expect(simplifyDebts(net, false).length).toBeGreaterThan(simplifyDebts(net, true).length);
  });
  it("sempre zera os saldos e nunca usa mais pagamentos que o guloso", () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let k = 0; k < 200; k++) {
      const n = 2 + Math.floor(rnd() * 8);
      const vals = Array.from({ length: n - 1 }, () => Math.round((rnd() - 0.5) * 2000));
      vals.push(-vals.reduce((a, b) => a + b, 0));
      const net = Object.fromEntries(vals.map((v, i) => ["m" + i, v]));
      const out = simplifyDebts(net);
      const bal: Record<string, number> = { ...net };
      for (const t of out) { bal[t.from]! += t.amountMinor; bal[t.to]! -= t.amountMinor; }
      expect(Object.values(bal).every((v) => v === 0)).toBe(true);
      expect(out.length).toBeLessThanOrEqual(vals.filter((v) => v !== 0).length - 1 || 0);
    }
  });
});
