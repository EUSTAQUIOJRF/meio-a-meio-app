import { describe, expect, it } from "vitest";
import { splitExact, splitPercent } from "../src/split";

describe("splitPercent", () => {
  it("50/50 de 100,01 dá o centavo ao primeiro", () => {
    expect(splitPercent(10001, [50, 50])).toEqual({ ok: true, shares: [5001, 5000] });
  });
  it("60/40", () => {
    expect(splitPercent(10000, [60, 40])).toEqual({ ok: true, shares: [6000, 4000] });
  });
  it("33,33 + 33,33 + 33,34 soma o total sem perder centavo", () => {
    const r = splitPercent(10000, [33.33, 33.33, 33.34]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.shares.reduce((a, b) => a + b, 0)).toBe(10000);
  });
  it("quem tem 0% não paga nada", () => {
    expect(splitPercent(999, [100, 0])).toEqual({ ok: true, shares: [999, 0] });
  });
  it("recusa soma diferente de 100", () => {
    expect(splitPercent(1000, [50, 40])).toEqual({ ok: false, reason: "sum" });
    expect(splitPercent(1000, [60, 50])).toEqual({ ok: false, reason: "sum" });
  });
  it("recusa negativo e lista vazia", () => {
    expect(splitPercent(1000, [120, -20])).toEqual({ ok: false, reason: "negative" });
    expect(splitPercent(1000, [])).toEqual({ ok: false, reason: "empty" });
  });
  it("soma sempre fecha em 20 mil casos aleatórios", () => {
    for (let i = 0; i < 20000; i++) {
      const n = 2 + Math.floor(Math.random() * 5);
      const cuts = Array.from({ length: n - 1 }, () => Math.floor(Math.random() * 10001)).sort((a, b) => a - b);
      const w = [...cuts, 10000].map((c, k) => c - (k === 0 ? 0 : cuts[k - 1]!));
      const total = 1 + Math.floor(Math.random() * 5_000_000);
      const r = splitPercent(total, w.map((x) => x / 100));
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.shares.reduce((a, b) => a + b, 0)).toBe(total);
    }
  });
});

describe("splitExact", () => {
  it("aceita valores que somam o total", () => {
    expect(splitExact(10000, [7000, 3000])).toEqual({ ok: true, shares: [7000, 3000] });
  });
  it("recusa soma diferente do total", () => {
    expect(splitExact(10000, [7000, 2999])).toEqual({ ok: false, reason: "sum" });
    expect(splitExact(10000, [7000, 3001])).toEqual({ ok: false, reason: "sum" });
  });
  it("recusa valor negativo ou quebrado", () => {
    expect(splitExact(100, [150, -50])).toEqual({ ok: false, reason: "negative" });
    expect(splitExact(100, [50.5, 49.5])).toEqual({ ok: false, reason: "negative" });
  });
});
