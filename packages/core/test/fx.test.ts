import { describe, expect, it } from "vitest";
import { convertScaled, parseRate, rateFromScaled } from "../src/fx";

describe("parseRate", () => {
  it("aceita vírgula e ponto", () => {
    expect(parseRate("5,4321")).toBe(5432100);
    expect(parseRate("5.4321")).toBe(5432100);
    expect(parseRate("1")).toBe(1000000);
  });
  it("arredonda na 6ª casa", () => {
    expect(parseRate("5.1234565")).toBe(5123457);
    expect(parseRate("5.1234564")).toBe(5123456);
  });
  it("rejeita inválidos", () => {
    for (const bad of ["", "abc", "0", "0,0000001", "-1", "1,2,3", "5.", ".5"]) expect(parseRate(bad)).toBeNull();
  });
  it("rateFromScaled", () => { expect(rateFromScaled(5432100)).toBe(5.4321); });
});

describe("convertScaled", () => {
  it("100,00 USD a 5,4321 = 543,21", () => { expect(convertScaled(10000, 5432100)).toBe(54321); });
  it("meio centavo arredonda para cima", () => {
    expect(convertScaled(1, 500000)).toBe(1); // 0,01 * 0,5 = 0,005 -> 0,01
    expect(convertScaled(3, 500000)).toBe(2); // 1,5 -> 2
    expect(convertScaled(1, 499999)).toBe(0);
  });
  it("cotação 1 não altera", () => { expect(convertScaled(123456789, 1000000)).toBe(123456789); });
  it("valores grandes não perdem precisão", () => {
    expect(convertScaled(9_000_000_000_00, 123456789012)).toBe(Number((900000000000n * 123456789012n + 500000n) / 1000000n));
  });
  it("confere com a conta decimal em 20 mil casos aleatórios", () => {
    let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 20000; i++) {
      const m = Math.floor(rnd() * 5_000_000_00); const r = 1 + Math.floor(rnd() * 20_000_000);
      expect(convertScaled(m, r)).toBe(Number((BigInt(m) * BigInt(r) * 2n + 1_000_000n) / 2_000_000n));
    }
  });
});
