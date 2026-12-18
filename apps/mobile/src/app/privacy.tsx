import { useRouter } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, Text } from 'react-native';
import { Screen } from '@/components/Screen';
import { useLang } from '@/lib/lang';
import { t } from '@/lib/i18n';
import { useUi } from '@/lib/theme';
import doc from '@/lib/privacy.json';

export default function Privacy() {
  const router = useRouter();
  const s = useUi();
  const { lang } = useLang();
  const d = lang === 'en' ? doc.en : doc.pt;
  return (
    <Screen>
      <Text style={s.title}>{d.title}</Text>
      <Text style={s.text}>{d.intro}</Text>
      {d.sections.map((sec) => (
        <Fragment key={sec.h}>
          <Text style={s.h2}>{sec.h}</Text>
          {sec.p.map((p, i) => <Text key={`${sec.h}${i}`} style={s.text}>{p}</Text>)}
        </Fragment>
      ))}
      <Text style={s.hint}>{d.contactLabel}: {doc.contact}</Text>
      <Text style={s.hint}>{d.updatedLabel}: {doc.updated}</Text>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}><Text style={s.link}>{t('back')}</Text></Pressable>
    </Screen>
  );
}
