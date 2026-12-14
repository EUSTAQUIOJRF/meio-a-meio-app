import { apportion, convertMinor, type Minor } from "./money.js";

export type MemberId = string;

export type Split =
  | { mode: "equal"; among: MemberId[] }
  | { mode: "percent"; percents: Record<MemberId, number> }
  | { mode: "exact"; amounts: Record<MemberId, Minor> }
  | { mode: "full"; payer: MemberId; among: MemberId[] };

export interface Expense {
  id: string;
  kind: "expense";
  /** quem pagou (1 pagador no MVP) */
  paidBy: MemberId;
  /** valor em centavos da moeda da despesa */
  amountMinor: Minor;
  /** unidades da moeda principal por 1 unidade da moeda da despesa */
  rate: number;
  split: Split;
  date: string;
  deleted?: boolean;
}

export interface Settlement {
  id: string;
  kind: "settle";
  /** quem pagou ao outro */
  from: MemberId;
  to: MemberId;
  amountMinor: Minor;
  rate: number;
  date: string;
  deleted?: boolean;
}

export type Entry = Expense | Settlement;

/** Entra no saldo se não foi excluído e a data já chegou. `today` é AAAA-MM-DD no fuso do usuário. */
export function isCounted(e: Entry, today: string): boolean {
  return !e.deleted && e.date <= today;
}

/**
 * Parte de cada membro, em centavos da **moeda principal**. A soma é exatamente o total convertido.
 * (Converte o total uma vez e reparte, para o resultado fechar sempre em zero.)
 */
export function sharesInBase(e: Expense): Record<MemberId, Minor> {
  const totalBase = convertMinor(e.amountMinor, e.rate);
  const s = e.split;
  const out: Record<MemberId, Minor> = {};
  let ids: MemberId[], weights: number[];
  switch (s.mode) {
    case "equal":
      ids = [...s.among];
      weights = ids.map(() => 1);
      break;
    case "percent": {
      ids = Object.keys(s.percents);
      const pcts = ids.map((i) => s.percents[i]!);
      const sum = pcts.reduce((a, b) => a + b, 0);
      if (Math.abs(sum - 100) > 0.01) throw new RangeError("as porcentagens precisam somar 100");
      weights = pcts.map((p) => Math.round(p * 100)); // centésimos de ponto percentual
      break;
    }
    case "exact": {
      ids = Object.keys(s.amounts);
      const vals = ids.map((i) => s.amounts[i]!);
      const sum = vals.reduce((a, b) => a + b, 0);
      if (Math.abs(sum - e.amountMinor) > 1) throw new RangeError("os valores exatos precisam somar o total");
      weights = vals;
      break;
    }
    case "full":
      ids = s.among.filter((i) => i !== s.payer);
      if (ids.length === 0) throw new RangeError("ninguém para dever");
      weights = ids.map(() => 1);
      break;
  }
  const parts = apportion(totalBase, weights);
  ids.forEach((id, i) => (out[id] = (out[id] ?? 0) + parts[i]!));
  return out;
}

/**
 * Saldo líquido por membro, em centavos da moeda principal.
 * Positivo = tem a receber. Negativo = deve. A soma de todos é sempre 0.
 */
export function netBalances(entries: readonly Entry[], today: string): Record<MemberId, Minor> {
  const net: Record<MemberId, Minor> = {};
  const add = (id: MemberId, v: Minor) => (net[id] = (net[id] ?? 0) + v);
  for (const e of entries) {
    if (!isCounted(e, today)) continue;
    if (e.kind === "expense") {
      add(e.paidBy, convertMinor(e.amountMinor, e.rate));
      for (const [id, v] of Object.entries(sharesInBase(e))) add(id, -v);
    } else {
      const v = convertMinor(e.amountMinor, e.rate);
      add(e.from, v);
      add(e.to, -v);
    }
  }
  return net;
}

/** Quem paga quem com o menor número de transferências (guloso: maior devedor paga o maior credor). */
export function simplifyDebts(net: Record<MemberId, Minor>): { from: MemberId; to: MemberId; amountMinor: Minor }[] {
  const cred = Object.entries(net).filter(([, v]) => v > 0).map(([id, v]) => ({ id, v })).sort((a, b) => b.v - a.v || a.id.localeCompare(b.id));
  const debt = Object.entries(net).filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v })).sort((a, b) => b.v - a.v || a.id.localeCompare(b.id));
  const out: { from: MemberId; to: MemberId; amountMinor: Minor }[] = [];
  let i = 0, j = 0;
  while (i < debt.length && j < cred.length) {
    const d = debt[i]!, c = cred[j]!;
    const m = Math.min(d.v, c.v);
    out.push({ from: d.id, to: c.id, amountMinor: m });
    d.v -= m; c.v -= m;
    if (d.v === 0) i++;
    if (c.v === 0) j++;
  }
  return out;
}
