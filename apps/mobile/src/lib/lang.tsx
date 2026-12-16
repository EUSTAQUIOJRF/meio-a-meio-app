import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getLang, setLang, type Lang } from './i18n';

type Ctx = { lang: Lang; setLanguage: (l: Lang) => void };
const LangContext = createContext<Ctx | null>(null);
const KEY = 'lang';

/** Idioma do app. Começa pelo idioma do aparelho; a escolha do usuário fica salva. */
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(getLang());
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v === 'pt-BR' || v === 'en') { setLang(v); setL(v); } }).catch(() => {});
  }, []);
  const value = useMemo<Ctx>(() => ({
    lang,
    setLanguage: (l) => { setLang(l); setL(l); AsyncStorage.setItem(KEY, l).catch(() => {}); },
  }), [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

/** Chame nas telas: faz a tela redesenhar quando o idioma muda. */
export function useLang(): Ctx {
  const v = useContext(LangContext);
  if (!v) throw new Error('LangProvider ausente');
  return v;
}
