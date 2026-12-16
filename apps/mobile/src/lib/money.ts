import { getLocales } from 'expo-localization';
import { toMinor } from '@zeroazero/core';

const locale = getLocales()[0]?.languageTag ?? 'pt-BR';

export function fmt(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(minor / 100);
  } catch {
    // motor sem Intl completo: formata na mão
    return `${currency} ${(minor / 100).toFixed(2).replace('.', ',')}`;
  }
}

/** Símbolo da moeda para mostrar junto do campo de valor (R$, US$, €...). */
export function currencySymbol(currency: string): string {
  // formatToParts não existe no Hermes (Expo Go): tira os números e separadores do valor formatado
  const sym = fmt(0, currency).replace(/[\d.,\s\u00a0\u202f]/g, '');
  return sym || currency;
}

/** "12,50", "1.234,50", "12.50" → centavos. Retorna null se não for um número válido. */
export function parseAmount(text: string): number | null {
  let s = text.trim().replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const m = toMinor(parseFloat(s));
  return m > 0 ? m : null;
}

/** Data de hoje (AAAA-MM-DD) no relógio do aparelho. */
export function todayLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
