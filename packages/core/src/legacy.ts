import { convertScaled, parseRate } from "./fx";
import type { Minor } from "./money";

/** Importação do backup JSON do app antigo "Meio a Meio" (PWA). Só leitura e conversão, sem acesso ao banco. */
type P = "a" | "b";
type LegacyCat = { id: string; name: string; emoji?: string };
type LegacyItem = {
  id: string; type: "expense" | "settle"; desc?: string; amount: number; currency: string; rate?: number;
  category?: string; paidBy: P; split?: { mode?: string; a?: number; b?: number }; notes?: string; deleted?: boolean;
  date: string; series?: { id: string; i: number; n: number }; createdAt?: number; updatedAt?: number;
};
export type LegacyBackup = { app: string; config: { names: { a: string; b: string }; base: string; categories?: LegacyCat[] }; items: Record<string, LegacyItem> };

export type PlanRow = { amount_minor: Minor; amount_base_minor: Minor; spent_on: string; weights: [number, number] };
export type PlanEvent =
  | { kind: "expense"; at: number; description: string; notes: string; category: { name: string; emoji: string } | null; currency: string; rateScaled: number; paidBy: P; rows: PlanRow[] }
  | { kind: "settle"; at: number; from: P; to: P; currency: string; rateScaled: number; amount_minor: Minor; amount_base_minor: Minor; date: string };

export type LegacyPlan = {
  base: string; names: { a: string; b: string };
  categories: { name: string; emoji: string }[];
  events: PlanEvent[];
  invalid: { desc: string; date: string; amount: number; reason: string }[];
  summary: { expenses: number; installmentSeries: number; settlements: number; deletedSkipped: number; invalidSkipped: number; currencies: string[]; firstDate: string | null; lastDate: string | null };
};

export function parseLegacyBackup(text: string): { ok: true; backup: LegacyBackup } | { ok: false; error: string } {
  let d: unknown;
  try { d = JSON.parse(text); } catch { return { ok: false, error: "json" }; }
  const b = d as LegacyBackup;
  if (!b || b.app !== "meio-a-meio" || !b.items || typeof b.items !== "object" || !b.config?.names || !b.config.base) return { ok: false, error: "format" };
  return { ok: true, backup: b };
}

const cents = (n: number): Minor => Math.round((Number(n) + Number.EPSILON) * 100);
const other = (p: P): P => (p === "a" ? "b" : "a");

function conv(minor: Minor, currency: string, base: string, rate?: number): { scaled: number; base: Minor } | null {
  if (currency === base) return { scaled: 1_000_000, base: minor };
  const scaled = parseRate(Number(rate).toFixed(6));
  if (!scaled) return null;
  return { scaled, base: convertScaled(minor, scaled) };
}

function weightsOf(it: LegacyItem, minor: Minor): [number, number] {
  const s = it.split ?? {};
  switch (s.mode) {
    case "percent": { const a = Number(s.a) || 0, b = Number(s.b) || 0; return a + b > 0 ? [a, b] : [1, 1]; }
    case "exact": { const a = cents(Number(s.a) || 0), b = cents(Number(s.b) || 0); return a + b > 0 ? [a, b] : [1, 1]; }
    case "full": return it.paidBy === "a" ? [0, 1] : [1, 0];
    default: return [1, 1];
  }
  void minor;
}

export function buildLegacyPlan(bk: LegacyBackup): LegacyPlan {
  const base = bk.config.base;
  const catById = new Map((bk.config.categories ?? []).map((c) => [c.id, c]));
  const usedCats = new Map<string, { name: string; emoji: string }>();
  const events: PlanEvent[] = [];
  const invalid: LegacyPlan["invalid"] = [];
  const bad = (it: LegacyItem, reason: string) => { invalidSkipped++; invalid.push({ desc: it.desc ?? (it.type === "settle" ? "Acerto" : ""), date: it.date ?? "", amount: Number(it.amount), reason }); };
  let deletedSkipped = 0, invalidSkipped = 0, series = 0, settlements = 0, expenses = 0;
  const currencies = new Set<string>();
  const dates: string[] = [];
  const bySeries = new Map<string, LegacyItem[]>();
  const singles: LegacyItem[] = [];

  for (const it of Object.values(bk.items)) {
    if (it.deleted) { deletedSkipped++; continue; }
    if (it.type === "expense" && it.series?.id) { const l = bySeries.get(it.series.id) ?? []; l.push(it); bySeries.set(it.series.id, l); }
    else singles.push(it);
  }

  const catOf = (id?: string) => {
    const c = id ? catById.get(id) : undefined;
    if (!c) return null;
    const v = { name: c.name, emoji: c.emoji ?? "" };
    usedCats.set(c.name.toLowerCase(), v);
    return v;
  };

  const makeExpense = (list: LegacyItem[]): void => {
    const first = list[0]!;
    const rows: PlanRow[] = [];
    let scaledFirst = 0;
    for (const it of list) {
      const minor = cents(it.amount);
      const c = minor > 0 ? conv(minor, it.currency, base, it.rate) : null;
      if (minor <= 0) { bad(it, "valor"); return; }
      if (!c) { bad(it, "cotação"); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(it.date ?? "")) { bad(it, "data"); return; }
      if (!scaledFirst) scaledFirst = c.scaled;
      if (c.scaled !== scaledFirst) { bad(it, "cotação diferente entre parcelas"); return; }
      rows.push({ amount_minor: minor, amount_base_minor: c.base, spent_on: it.date, weights: weightsOf(it, minor) });
    }
    currencies.add(first.currency);
    rows.forEach((r) => dates.push(r.spent_on));
    expenses += list.length;
    if (list.length > 1) series++;
    events.push({
      kind: "expense", at: Math.min(...list.map((x) => x.createdAt ?? x.updatedAt ?? 0)),
      description: (first.desc ?? "").trim().slice(0, 200) || "Despesa", notes: (first.notes ?? "").trim(),
      category: catOf(first.category), currency: first.currency, rateScaled: scaledFirst, paidBy: first.paidBy, rows,
    });
  };

  for (const l of bySeries.values()) {
    l.sort((a, b) => (a.series!.i - b.series!.i));
    if (l.length > 60) { l.forEach((x) => bad(x, "mais de 60 parcelas")); continue; }
    // parcelas da mesma série com pagadores diferentes viram despesas separadas (o app novo tem um pagador por série)
    const byPayer = new Map<string, LegacyItem[]>();
    for (const x of l) { const g = byPayer.get(x.paidBy) ?? []; g.push(x); byPayer.set(x.paidBy, g); }
    for (const g of byPayer.values()) makeExpense(g);
  }
  for (const it of singles) {
    if (it.type === "settle") {
      const minor = cents(it.amount);
      const c = minor > 0 ? conv(minor, it.currency, base, it.rate) : null;
      if (!c || !/^\d{4}-\d{2}-\d{2}$/.test(it.date ?? "")) { bad(it, "acerto inválido"); continue; }
      settlements++; currencies.add(it.currency); dates.push(it.date);
      events.push({ kind: "settle", at: it.createdAt ?? it.updatedAt ?? 0, from: it.paidBy, to: other(it.paidBy), currency: it.currency, rateScaled: c.scaled, amount_minor: minor, amount_base_minor: c.base, date: it.date });
    } else makeExpense([it]);
  }
  events.sort((x, y) => x.at - y.at);
  dates.sort();
  return {
    base, names: { a: bk.config.names.a, b: bk.config.names.b },
    categories: [...usedCats.values()], events, invalid,
    summary: { expenses, installmentSeries: series, settlements, deletedSkipped, invalidSkipped, currencies: [...currencies].sort(), firstDate: dates[0] ?? null, lastDate: dates[dates.length - 1] ?? null },
  };
}
