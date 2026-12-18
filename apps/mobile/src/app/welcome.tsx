import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { ZeroLogo } from '@/components/ZeroLogo';
import { useLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import { WELCOME_KEY } from '@/lib/welcome';
import { useTheme, useUi } from '@/lib/theme';

const slides = [
  { icon: '👥', title: 'wTitle1', body: 'wBody1' },
  { icon: '🧾', title: 'wTitle2', body: 'wBody2' },
  { icon: '✅', title: 'wTitle3', body: 'wBody3' },
] as const;

export default function Welcome() {
  const s = useUi();
  const { c } = useTheme();
  const router = useRouter();
  useLang();
  const [i, setI] = useState(0);
  const last = i === slides.length - 1;
  const slide = slides[i]!;

  async function finish() {
    await AsyncStorage.setItem(WELCOME_KEY, '1');
    router.replace('/');
  }

  return (
    <Screen center>
      <View style={{ alignItems: 'center', gap: 18, paddingVertical: 12 }}>
        <ZeroLogo width={120} />
        <Text style={{ fontSize: 56 }}>{slide.icon}</Text>
        <Text style={[s.title, { textAlign: 'center' }]}>{t(slide.title)}</Text>
        <Text style={{ color: c.text, fontSize: 16, lineHeight: 24, textAlign: 'center' }}>{t(slide.body)}</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          {slides.map((_, k) => (
            <View key={k} style={{ width: k === i ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: k === i ? c.accent : c.border }} />
          ))}
        </View>
      </View>
      <Pressable style={s.button} onPress={() => (last ? finish() : setI(i + 1))}>
        <Text style={s.buttonText}>{last ? t('wStart') : t('wNext')}</Text>
      </Pressable>
      {!last && (
        <Pressable onPress={finish} style={{ alignItems: 'center', padding: 12 }}>
          <Text style={{ color: c.muted }}>{t('wSkip')}</Text>
        </Pressable>
      )}
    </Screen>
  );
}
