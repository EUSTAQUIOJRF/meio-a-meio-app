import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Field } from '@/components/Field';
import { LanguagePills } from '@/components/LanguagePills';
import { Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { useLang } from '@/lib/lang';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { t } from '@/lib/i18n';
import { useTheme, useUi } from '@/lib/theme';

type Usage = { plan: string; used_today: number; daily_limit: number | null };

export default function Profile() {
  const router = useRouter();
  const s = useUi();
  useLang();
  const { c, mode, setMode } = useTheme();
  const { session } = useSession();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { supabase.rpc('my_usage').then(({ data }) => { if (data) setUsage(data); }); }, []);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function removeAccount() {
    if (busy) return;
    setBusy(true); setError('');
    const { error: e } = await supabase.rpc('delete_account');
    if (e) { setBusy(false); setError(t('errGeneric')); return; }
    await supabase.auth.signOut();
  }

  if (deleting)
    return (
      <Screen center>
        <Text style={s.title}>{t('deleteAccount')}</Text>
        <Text style={s.text}>{t('deleteAccountWarn')}</Text>
        <Field label={t('deleteAccountType')} value={word} onChangeText={setWord} autoCapitalize="characters" />
        <Pressable
          style={[s.button, { backgroundColor: c.neg }, (word.trim().toUpperCase() !== t('deleteWord') || busy) && s.disabled]}
          disabled={word.trim().toUpperCase() !== t('deleteWord') || busy} onPress={removeAccount}>
          <Text style={s.buttonText}>{t('yesDeleteAccount')}</Text>
        </Pressable>
        {!!error && <Text style={s.error}>{error}</Text>}
        <Pressable onPress={() => { setDeleting(false); setWord(''); setError(''); }}><Text style={s.link}>{t('back')}</Text></Pressable>
      </Screen>
    );

  return (
    <Screen>
      <Text style={s.title}>{t('profile')}</Text>
      <Text style={s.h2}>{t('account')}</Text>
      <View style={s.card}>
        <Text style={s.cardTitle}>{session?.user.email ?? ''}</Text>
        <Text style={s.cardSub}>
          {t('plan')}: {usage?.plan === 'premium' ? t('planPremium') : t('planFree')}
          {usage && usage.daily_limit !== null ? ` · ${usage.used_today}/${usage.daily_limit} ${t('planFreeInfo')}` : ''}
        </Text>
      </View>
      <Text style={s.h2}>{t('language')}</Text>
      <LanguagePills />
      <Text style={s.h2}>{t('appearance')}</Text>
      <View style={s.wrap}>
        <Pill label={t('themeSystem')} on={mode === 'system'} onPress={() => setMode('system')} />
        <Pill label={t('themeLight')} on={mode === 'light'} onPress={() => setMode('light')} />
        <Pill label={t('themeDark')} on={mode === 'dark'} onPress={() => setMode('dark')} />
      </View>
      <Pressable onPress={() => router.push('/privacy')}><Text style={s.link}>{t('privacy')}</Text></Pressable>
      <Pressable onPress={() => supabase.auth.signOut()}><Text style={s.link}>{t('signOut')}</Text></Pressable>
      <Pressable onPress={() => setDeleting(true)}><Text style={[s.link, { color: c.neg }]}>{t('deleteAccount')}</Text></Pressable>
      <Pressable onPress={back}><Text style={s.link}>{t('back')}</Text></Pressable>
    </Screen>
  );
}
