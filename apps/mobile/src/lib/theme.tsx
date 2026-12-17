import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

export type Mode = 'system' | 'light' | 'dark';

export const palettes = {
  dark: {
    bg: '#071210', surface: '#0D1D1A', border: '#1E3A35', text: '#E8F5F2', muted: '#86A39D',
    accent: '#5EEAD4', onAccent: '#062B26', amber: '#FCD34D', onAmber: '#3B2A00',
    pos: '#4ADE80', neg: '#FB923C', tile: '#12302B', symbol: '#5EEAD4', symbolOpacity: 0.22,
  },
  light: {
    bg: '#F4F8F7', surface: '#FFFFFF', border: '#B9CCC8', text: '#04120F', muted: '#35504A',
    accent: '#0B5E57', onAccent: '#FFFFFF', amber: '#FCD34D', onAmber: '#3B2A00',
    pos: '#0B6B45', neg: '#B03A0A', tile: '#DDF0EC', symbol: '#0F766E', symbolOpacity: 0.11,
  },
} as const;
export type Palette = { [K in keyof (typeof palettes)['dark']]: (typeof palettes)['dark'][K] extends number ? number : string };

type Ctx = { c: Palette; dark: boolean; mode: Mode; setMode: (m: Mode) => void };
const ThemeContext = createContext<Ctx | null>(null);
const KEY = 'theme-mode';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<Mode>('system');
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v === 'light' || v === 'dark' || v === 'system') setModeState(v); }).catch(() => {});
  }, []);
  const setMode = (m: Mode) => { setModeState(m); AsyncStorage.setItem(KEY, m).catch(() => {}); };
  const dark = mode === 'system' ? system !== 'light' : mode === 'dark'; // sem informação do aparelho: escuro
  const value = useMemo<Ctx>(() => ({ c: palettes[dark ? 'dark' : 'light'], dark, mode, setMode }), [dark, mode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Ctx {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('ThemeProvider ausente');
  return v;
}

/** Estilos que dependem do tema. Uso: const s = useUi(). */
export function useUi() {
  const { c } = useTheme();
  return useMemo(() => StyleSheet.create({
    content: { padding: 20, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
    center: { flexGrow: 1, justifyContent: 'center' },
    title: { fontSize: 28, fontWeight: '700', color: c.accent },
    h1: { fontSize: 24, fontWeight: '700', color: c.text },
    h2: { fontSize: 16, fontWeight: '700', color: c.text, marginTop: 6 },
    text: { color: c.text },
    hint: { color: c.muted, fontSize: 13 },
    label: { fontSize: 13, fontWeight: '600', color: c.text },
    error: { color: c.neg },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 16, padding: 12 },
    cardTitle: { fontSize: 16, fontWeight: '600', color: c.text },
    cardSub: { color: c.muted, fontSize: 12, marginTop: 2 },
    field: { gap: 6 },
    inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 14 },
    input: { flex: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: c.text },
    prefix: { paddingLeft: 12, fontSize: 16, fontWeight: '700', color: c.amber },
    button: { backgroundColor: c.accent, borderRadius: 14, padding: 14, alignItems: 'center' },
    buttonText: { color: c.onAccent, fontWeight: '700', fontSize: 16 },
    disabled: { opacity: 0.45 },
    link: { color: c.accent, textAlign: 'center', paddingVertical: 8, fontWeight: '600' },
    pill: { borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
    pillOn: { backgroundColor: c.accent, borderColor: c.accent },
    pillText: { color: c.text, fontWeight: '600', fontSize: 13 },
    pillTextOn: { color: c.onAccent },
    tile: { width: 38, height: 38, borderRadius: 12, backgroundColor: c.tile, alignItems: 'center', justifyContent: 'center' },
    pos: { color: c.pos, fontWeight: '700' },
    neg: { color: c.neg, fontWeight: '700' },
    code: { fontSize: 22, fontWeight: '800', color: c.accent, letterSpacing: 1, textAlign: 'center', marginBottom: 8 },
    fab: { position: 'absolute', right: 20, bottom: 24, width: 58, height: 58, borderRadius: 29, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  }), [c]);
}
