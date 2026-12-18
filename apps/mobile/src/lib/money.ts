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

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** AAAA-MM-DD → dd/mm/aaaa (pt) ou mm/dd/yyyy (en). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return getLang() === 'pt-BR' ? `${d}/${m}/${y}` : `${m}/${d}/${y}`;
}

/** Lê dd/mm/aaaa (pt) ou mm/dd/yyyy (en) e devolve AAAA-MM-DD, ou null se não existir. */
export function parseDate(text: string): string | null {
  const m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(text.trim());
  if (!m) return null;
  const pt = getLang() === 'pt-BR';
  const day = Number(pt ? m[1] : m[2]);
  const month = Number(pt ? m[2] : m[1]);
  const year = Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Soma `n` dias a uma data AAAA-MM-DD. */
export function shiftDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const x = new Date(y!, m! - 1, d! + n);
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
}

/** Centavos → texto para campo de digitação, com a vírgula ou ponto do idioma. */
export function minorToInput(minor: number): string {
  return (minor / 100).toFixed(2).replace('.', decimalMark());
}

/** Campo vazio vale 0; texto inválido devolve null. */
export function parseAmountOrZero(text: string): number | null {
  return text.trim() === '' ? 0 : parseAmount(text);
}

const MONTHS_PT = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** '2026-12-17' ou '2026-12' -> 'Dezembro 2026' / 'December 2026'. */
export function monthLabel(iso: string): string {
  const y = iso.slice(0, 4);
  const m = Number(iso.slice(5, 7)) - 1;
  const names = getLang() === 'pt-BR' ? MONTHS_PT : MONTHS_EN;
  const n = names[m] ?? '';
  return `${n.charAt(0).toUpperCase()}${n.slice(1)} ${y}`;
}
