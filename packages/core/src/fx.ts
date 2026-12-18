import type { Minor } from "./money";

/** Cotação como texto ("5,4321" ou "5.4321") -> inteiro com 6 casas decimais (5432100), ou null se inválida. */
export function parseRate(text: string): number | null {
  const s = text.trim().replace(",", ".");
  const m = /^(\d{1,9})(?:\.(\d{1,10}))?$/.exec(s);
  if (!m) return null;
  const frac = (m[2] ?? "").padEnd(7, "0");
  // arredonda na 6ª casa (meio para cima) olhando a 7ª
  let scaled = Number(m[1]) * 1_000_000 + Number(frac.slice(0, 6));
  if (Number(frac[6]) >= 5) scaled += 1;
  return scaled > 0 ? scaled : null;
}

/** Cotação escalada (6 casas) -> número para enviar ao banco (ex.: 5432100 -> 5.4321). */
export function rateFromScaled(scaled: number): number {
  return scaled / 1_000_000;
}

/**
 * Converte centavos pela cotação escalada, arredondando meio para cima, só com inteiros.
 * Dá exatamente o mesmo que `round(amount * rate)` do Postgres (numeric), sem erro de ponto flutuante.
 */
export function convertScaled(minor: Minor, scaled: number): Minor {
  if (!Number.isInteger(minor) || minor < 0) throw new RangeError("valor inválido");
  if (!Number.isInteger(scaled) || scaled <= 0) throw new RangeError("cotação inválida");
  const p = BigInt(minor) * BigInt(scaled);
  const q = (p + 500_000n) / 1_000_000n;
  return Number(q);
}
