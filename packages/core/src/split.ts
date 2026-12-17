import { apportion, type Minor } from "./money";

export type SplitResult =
  | { ok: true; shares: Minor[] }
  | { ok: false; reason: "empty" | "negative" | "sum" };

/**
 * Divisão por porcentagem. `percents` em pontos percentuais (ex.: 33.33), uma entrada por pessoa;
 * 0 = não participa. Precisa somar exatamente 100 (até 2 casas). O centavo que sobra segue a regra de `apportion`.
 */
export function splitPercent(total: Minor, percents: readonly number[]): SplitResult {
  if (percents.length === 0) return { ok: false, reason: "empty" };
  if (percents.some((p) => !(p >= 0))) return { ok: false, reason: "negative" };
  const weights = percents.map((p) => Math.round(p * 100)); // centésimos de ponto percentual
  if (weights.reduce((s, w) => s + w, 0) !== 10000) return { ok: false, reason: "sum" };
  return { ok: true, shares: apportion(total, weights) };
}

/** Divisão por valores exatos (centavos). A soma precisa ser exatamente o total. */
export function splitExact(total: Minor, amounts: readonly Minor[]): SplitResult {
  if (amounts.length === 0) return { ok: false, reason: "empty" };
  if (amounts.some((a) => !Number.isInteger(a) || a < 0)) return { ok: false, reason: "negative" };
  if (amounts.reduce((s, a) => s + a, 0) !== total) return { ok: false, reason: "sum" };
  return { ok: true, shares: [...amounts] };
}
