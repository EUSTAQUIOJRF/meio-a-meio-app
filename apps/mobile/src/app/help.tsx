import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { useLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import { useTheme, useUi } from '@/lib/theme';
import help from '@/lib/help.json';

export default function Help() {
  const router = useRouter();
  const s = useUi();
  const { c } = useTheme();
  const { lang } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const items = lang === 'en' ? help.en : help.pt;
  return (
    <Screen>
      <Text style={s.title}>{t('help')}</Text>
      <Text style={s.hint}>{t('helpSub')}</Text>
      {items.map((it, i) => (
        <View key={it.title} style={s.card}>
          <Pressable style={s.row} onPress={() => setOpen(open === i ? null : i)}>
            <View style={s.tile}><Text style={{ fontSize: 18 }}>{it.icon}</Text></View>
            <Text style={[s.cardTitle, { flex: 1 }]}>{it.title}</Text>
            <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
          </Pressable>
          {open === i && (
            <View style={{ gap: 8, marginTop: 10 }}>
              {it.body.map((p, k) => <Text key={k} style={s.text}>{p}</Text>)}
            </View>
          )}
        </View>
      ))}
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}><Text style={s.link}>{t('back')}</Text></Pressable>
    </Screen>
  );
}
