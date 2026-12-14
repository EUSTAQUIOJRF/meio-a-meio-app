/** Soma `months` meses a uma data ISO (AAAA-MM-DD) sem passar do último dia do mês de destino. */
export function addMonths(iso: string, months: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new RangeError("data inválida: " + iso);
  const y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3]);
  const total = y * 12 + mo + months;
  const ny = Math.floor(total / 12), nm = total - ny * 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const nd = Math.min(d, last);
  return `${String(ny).padStart(4, "0")}-${String(nm + 1).padStart(2, "0")}-${String(nd).padStart(2, "0")}`;
}

/** Datas de uma série de `n` parcelas mensais a partir de `firstIso`. */
export function installmentDates(firstIso: string, n: number): string[] {
  if (!Number.isInteger(n) || n < 1 || n > 60) throw new RangeError("parcelas: de 1 a 60");
  return Array.from({ length: n }, (_, i) => addMonths(firstIso, i));
}
