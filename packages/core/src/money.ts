/** Todo valor é um inteiro de centavos (`Minor`). Nunca usar decimal para dinheiro. */
export type Minor = number;

/** Converte "100,01" ou 100.01 em centavos, arredondando para o centavo mais próximo. */
export function toMinor(amount: number): Minor {
  if (!Number.isFinite(amount)) throw new RangeError("valor inválido");
  // o epsilon evita 1.005 * 100 = 100.49999999999999
  return Math.sign(amount) * Math.round(Math.abs(amount) * 100 + 1e-9);
}

export function fromMinor(minor: Minor): number {
  return minor / 100;
}

/** Converte centavos de uma moeda para centavos da moeda principal. `rate` = unidades da principal por 1 unidade da moeda. */
export function convertMinor(minor: Minor, rate: number): Minor {
  if (!Number.isFinite(rate) || rate <= 0) throw new RangeError("cotação inválida");
  const v = minor * rate;
  return Math.sign(v) * Math.round(Math.abs(v) + 1e-9);
}

/**
 * Reparte `total` (centavos) proporcionalmente a `weights` (inteiros >= 0), sem perder nem criar centavo.
 * Regra do centavo que sobra: método do maior resto. Em empate, vai para quem vem primeiro na lista
 * (a ordem de entrada dos membros no grupo). A soma do resultado é sempre exatamente `total`.
 */
export function apportion(total: Minor, weights: readonly number[]): Minor[] {
  if (!Number.isInteger(total)) throw new RangeError("total precisa ser inteiro (centavos)");
  if (weights.length === 0) throw new RangeError("sem pesos");
  const sum = weights.reduce((s, w) => s + w, 0);
  if (!(sum > 0)) throw new RangeError("a soma dos pesos precisa ser maior que zero");
  const sign = total < 0 ? -1 : 1;
  const t = Math.abs(total);
  const base = weights.map((w) => Math.floor((t * w) / sum));
  let left = t - base.reduce((s, b) => s + b, 0);
  const order = weights
    .map((w, i) => ({ i, rem: (t * w) / sum - Math.floor((t * w) / sum) }))
    .filter((x) => (weights[x.i] ?? 0) > 0)
    .sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length) {
    const o = order[k]!;
    base[o.i] = (base[o.i] ?? 0) + 1;
    left--;
  }
  return base.map((b) => sign * b);
}
