import { getLocales } from 'expo-localization';
import { toMinor } from '@zeroazero/core';
import { getLang } from './i18n';

/** Região de formatação: segue o idioma do app (pt-BR ou inglês, com a variante do aparelho se for en-*). */
function locale(): string {
  if (getLang() === 'pt-BR') return 'pt-BR';
  const tag = getLocales()[0]?.languageTag ?? '';
  return tag.startsWith('en') ? tag : 'en-US';
}

/** Moeda do aparelho (ex.: EUR na Itália), ou BRL se ele não informar. */
export function deviceCurrency(): string {
  const code = getLocales()[0]?.currencyCode ?? '';
  return /^[A-Z]{3}$/.test(code) ? code : 'BRL';
}

export const decimalMark = (): string => (getLang() === 'pt-BR' ? ',' : '.');

export function fmt(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(locale(), { style: 'currency', currency }).format(minor / 100);
  } catch {
    // motor sem Intl completo: formata na mão
    return `${currency} ${(minor / 100).toFixed(2).replace('.', decimalMark())}`;
  }
}

/** Símbolo da moeda para mostrar junto do campo de valor (R$, US$, €...). */
export function currencySymbol(currency: string): string {
  // formatToParts não existe no Hermes (Expo Go): tira os números e separadores do valor formatado
  const sym = fmt(0, currency).replace(/[\d.,\s\u00a0\u202f]/g, '');
  return sym || currency;
}

/**
 * Lê o valor digitado em qualquer formato comum: "12,50", "12.50", "1.234,50" (pt) ou "1,234.50" (en).
 * Retorna os centavos, ou null se não for um número válido maior que zero.
 */
export function parseAmount(text: string): number | null {
  const s = text.trim().replace(/[\s\u00a0]/g, '');
  if (!s) return null;
  let normalized: string | null = null;
  const comma = s.lastIndexOf(',');
  const dot = s.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    // os dois aparecem: o que vem por último é o decimal; o outro é separador de milhar
    const dec = comma > dot ? ',' : '.';
    const thou = dec === ',' ? '.' : ',';
    normalized = s.split(thou).join('').replace(dec, '.');
  } else if (comma >= 0 || dot >= 0) {
    const mark = comma >= 0 ? ',' : '.';
    const parts = s.split(mark);
    const last = parts[parts.length - 1];
    if (parts.length === 2 && last.length <= 2) normalized = parts.join('.'); // decimal
    else if (last.length === 3 && parts.slice(1).every((p) => p.length === 3)) normalized = parts.join(''); // milhar
  } else {
    normalized = s;
  }
  if (normalized === null || !/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const m = toMinor(parseFloat(normalized));
  return m > 0 ? m : null;
}

/** Data de hoje (AAAA-MM-DD) no relógio do aparelho. */
export function todayLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
