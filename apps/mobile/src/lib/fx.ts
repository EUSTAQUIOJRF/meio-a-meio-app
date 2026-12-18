/** Cotação grátis: Frankfurter (principal, tem histórico do dia) e ExchangeRate-API (reserva, só a cotação mais recente). */
export type RateResult = { rate: number; source: string };

async function getJson(url: string): Promise<any> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } finally { clearTimeout(timer); }
}

/** Quanto vale 1 unidade de `from` em `to`. `dateIso` no passado usa a cotação daquele dia; hoje ou futuro, a mais recente. */
export async function fetchRate(from: string, to: string, dateIso: string): Promise<RateResult | null> {
  if (from === to) return { rate: 1, source: '' };
  const today = new Date().toISOString().slice(0, 10);
  const when = dateIso < today ? dateIso : 'latest';
  try {
    const j = await getJson(`https://api.frankfurter.dev/v1/${when}?base=${from}&symbols=${to}`);
    const r = j?.rates?.[to];
    if (typeof r === 'number' && r > 0) return { rate: r, source: 'Frankfurter (ECB)' };
  } catch { /* tenta a reserva */ }
  try {
    const j = await getJson(`https://open.er-api.com/v6/latest/${from}`);
    const r = j?.rates?.[to];
    if (typeof r === 'number' && r > 0) return { rate: r, source: 'ExchangeRate-API' };
  } catch { /* sem cotação */ }
  return null;
}
