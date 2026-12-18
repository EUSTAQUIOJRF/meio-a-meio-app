import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Field } from '@/components/Field';
import { Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { normalizeCode } from '@/lib/invite';
import { useLang } from '@/lib/lang';
import { supabase } from '@/lib/supabase';
import { t } from '@/lib/i18n';
import { useUi } from '@/lib/theme';

type Guest = { id: string; display_name: string };

export default function Join() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string }>();
  const s = useUi();
  useLang();
  const [code, setCode] = useState('');
  const [groupName, setGroupName] = useState('');
  const [guests, setGuests] = useState<Guest[] | null>(null); // null = ainda na etapa do código
  const [claim, setClaim] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  /** Durante os testes (Expo Go) mostra também o erro técnico, para achar a causa. */
  const fail = (m: string) => (__DEV__ ? `${t('errGeneric')}\n[${m}]` : t('errGeneric'));

  async function preview(override?: string) {
    setBusy(true); setError('');
    const { data, error: e } = await supabase.rpc('invite_preview', { p_code: normalizeCode(override ?? code) });
    setBusy(false);
    if (e) { setError(e.message.startsWith('INVALID') ? t('errInvite') : fail(e.message)); return; }
    setGroupName(data.group_name); setGuests(data.guests ?? []);
  }

  async function join() {
    setBusy(true); setError('');
    const { data, error: e } = await supabase.rpc('join_group', {
      p_code: normalizeCode(code), p_name: name.trim(), p_claim_member: claim,
    });
    setBusy(false);
    if (e) { setError(e.message.startsWith('INVALID') ? t('errInvite') : fail(e.message)); return; }
    router.replace(`/group/${data}`);
  }

  useEffect(() => {
    if (params.code) { setCode(String(params.code)); preview(String(params.code)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.code]);

  function pick(g: Guest | null) {
    setClaim(g ? g.id : null);
    if (g) setName(g.display_name);
  }

  const codeOk = normalizeCode(code).length >= 8;
  return (
    <Screen>
      <Pressable onPress={() => router.back()}><Text style={[s.link, { textAlign: 'left' }]}>← {t('back')}</Text></Pressable>
      <Text style={s.title}>{t('joinWithCode')}</Text>
      {guests === null ? (
        <>
          <Field label={t('inviteCodeLabel')} hint={t('inviteCodeHint')} placeholder="abcd-1234-abcd-1234"
            autoCapitalize="none" autoCorrect={false} value={code} onChangeText={setCode} />
          <Pressable style={[s.button, (busy || !codeOk) && s.disabled]} disabled={busy || !codeOk} onPress={() => preview()}>
            <Text style={s.buttonText}>{t('continue')}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={s.h1}>{groupName}</Text>
          {guests.length > 0 && (
            <>
              <Text style={s.label}>{t('joinAs')}</Text>
              <Text style={s.hint}>{t('joinAsHint')}</Text>
              <View style={s.wrap}>
                {guests.map((g) => <Pill key={g.id} label={g.display_name} on={claim === g.id} onPress={() => pick(g)} />)}
                <Pill label={t('imNew')} on={claim === null} onPress={() => pick(null)} />
              </View>
            </>
          )}
          <Field label={t('myName')} placeholder={`${t('eg')} Franciely`} value={name} onChangeText={setName} />
          <Pressable style={[s.button, (busy || !name.trim()) && s.disabled]} disabled={busy || !name.trim()} onPress={join}>
            <Text style={s.buttonText}>{t('joinGroup')}</Text>
          </Pressable>
          <Pressable onPress={() => { setGuests(null); setClaim(null); setError(''); }}><Text style={s.link}>{t('back')}</Text></Pressable>
        </>
      )}
      {!!error && <Text style={s.error}>{error}</Text>}
    </Screen>
  );
}
