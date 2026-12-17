import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CurrencyPicker } from '@/components/CurrencyPicker';
import { Field } from '@/components/Field';
import { LanguagePills } from '@/components/LanguagePills';
import { Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { useLang } from '@/lib/lang';
import { deviceCurrency } from '@/lib/money';
import { supabase } from '@/lib/supabase';
import { t } from '@/lib/i18n';
import { useTheme, useUi } from '@/lib/theme';

type Group = { id: string; name: string; base_currency: string };

export default function Home() {
  const router = useRouter();
  const s = useUi();
  useLang();
  const { c, mode, setMode } = useTheme();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [me, setMe] = useState('');
  const [currency, setCurrency] = useState(deviceCurrency());
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('groups').select('id,name,base_currency').order('created_at');
    if (e) setError(t('errGeneric'));
    else setGroups(data ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create() {
    setError('');
    if (!name.trim()) { setError(t('errNeedName')); return; }
    if (!me.trim()) { setError(t('errNeedMe')); return; }
    if (!/^[A-Za-z]{3}$/.test(currency.trim())) { setError(t('errNeedCurrency')); return; }
    const { error: e } = await supabase.rpc('create_group', {
      p_name: name.trim(), p_base_currency: currency.trim().toUpperCase(), p_my_name: me.trim(),
    });
    if (e) { setError(e.message.startsWith('INVALID') ? t('errInvalid') : t('errGeneric')); return; }
    setCreating(false); setName(''); setMe('');
    load();
  }

  if (creating)
    return (
      <Screen center>
        <Text style={s.title}>{t('newGroup')}</Text>
        <Field label={t('groupName')} placeholder={`${t('eg')} Casa`} value={name} onChangeText={setName} />
        <Field label={t('myName')} placeholder={`${t('eg')} Eustáquio`} value={me} onChangeText={setMe} />
        <CurrencyPicker value={currency} onChange={setCurrency} />
        <Pressable style={s.button} onPress={create}><Text style={s.buttonText}>{t('create')}</Text></Pressable>
        {!!error && <Text style={s.error}>{error}</Text>}
        <Pressable onPress={() => { setCreating(false); setError(''); }}><Text style={s.link}>{t('back')}</Text></Pressable>
      </Screen>
    );

  return (
    <Screen>
      <Text style={s.title}>{t('myGroups')}</Text>
      {groups === null ? <Text style={s.hint}>{t('loading')}</Text> : groups.length === 0 ? <Text style={s.hint}>{t('noGroups')}</Text> : null}
      {(groups ?? []).map((g) => (
        <Pressable key={g.id} style={[s.card, s.row]} onPress={() => router.push(`/group/${g.id}`)}>
          <View style={[s.tile, { backgroundColor: c.amber }]}><Text style={{ color: c.onAmber, fontWeight: '800' }}>{g.name.slice(0, 2).toUpperCase()}</Text></View>
          <View style={{ flex: 1 }}><Text style={s.cardTitle}>{g.name}</Text><Text style={s.cardSub}>{g.base_currency}</Text></View>
          <Ionicons name="chevron-forward" size={20} color={c.muted} />
        </Pressable>
      ))}
      {!!error && <Text style={s.error}>{error}</Text>}
      <Pressable style={s.button} onPress={() => setCreating(true)}><Text style={s.buttonText}>{t('newGroup')}</Text></Pressable>
      <Pressable onPress={() => router.push('/join')}><Text style={s.link}>{t('joinWithCode')}</Text></Pressable>

      <Text style={s.h2}>{t('language')}</Text>
      <LanguagePills />
      <Text style={s.h2}>{t('appearance')}</Text>
      <View style={s.wrap}>
        <Pill label={t('themeSystem')} on={mode === 'system'} onPress={() => setMode('system')} />
        <Pill label={t('themeLight')} on={mode === 'light'} onPress={() => setMode('light')} />
        <Pill label={t('themeDark')} on={mode === 'dark'} onPress={() => setMode('dark')} />
      </View>
      <Pressable onPress={() => supabase.auth.signOut()}><Text style={s.link}>{t('signOut')}</Text></Pressable>
    </Screen>
  );
}
