import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { Field } from '@/components/Field';
import { normalizeCode } from '@/lib/invite';
import { supabase } from '@/lib/supabase';
import { t } from '@/lib/i18n';
import { ui } from '@/lib/ui';

type Guest = { id: string; display_name: string };

export default function Join() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [groupName, setGroupName] = useState('');
  const [guests, setGuests] = useState<Guest[] | null>(null); // null = ainda na etapa do código
  const [claim, setClaim] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function preview() {
    setBusy(true); setError('');
    const { data, error: e } = await supabase.rpc('invite_preview', { p_code: normalizeCode(code) });
    setBusy(false);
    if (e) { setError(e.message.startsWith('INVALID') ? t('errInvite') : t('errGeneric')); return; }
    setGroupName(data.group_name); setGuests(data.guests ?? []);
  }

  async function join() {
    setBusy(true); setError('');
    const { data, error: e } = await supabase.rpc('join_group', {
      p_code: normalizeCode(code), p_name: name.trim(), p_claim_member: claim,
    });
    setBusy(false);
    if (e) { setError(e.message.startsWith('INVALID') ? t('errInvite') : t('errGeneric')); return; }
    router.replace(`/group/${data}`);
  }

  function pick(g: Guest | null) {
    setClaim(g ? g.id : null);
    if (g) setName(g.display_name);
  }

  return (
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={ui.list} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()}><Text style={ui.link}>← {t('back')}</Text></Pressable>
        <Text style={ui.title}>{t('joinWithCode')}</Text>
        {guests === null ? (
          <>
            <Field label={t('inviteCodeLabel')} hint={t('inviteCodeHint')} placeholder="abcd-1234-abcd-1234"
              autoCapitalize="none" autoCorrect={false} value={code} onChangeText={setCode} />
            <Pressable style={[ui.button, (busy || normalizeCode(code).length < 8) && ui.disabled]}
              disabled={busy || normalizeCode(code).length < 8} onPress={preview}>
              <Text style={ui.buttonText}>{t('continue')}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={ui.h2}>{groupName}</Text>
            {guests.length > 0 && (
              <>
                <Text style={ui.label}>{t('joinAs')}</Text>
                <Text style={ui.hint}>{t('joinAsHint')}</Text>
                <View style={ui.wrap}>
                  {guests.map((g) => (
                    <Pressable key={g.id} style={[ui.chip, claim === g.id && ui.chipOn]} onPress={() => pick(g)}>
                      <Text style={[ui.chipText, claim === g.id && ui.chipTextOn]}>{g.display_name}</Text>
                    </Pressable>
                  ))}
                  <Pressable style={[ui.chip, claim === null && ui.chipOn]} onPress={() => pick(null)}>
                    <Text style={[ui.chipText, claim === null && ui.chipTextOn]}>{t('imNew')}</Text>
                  </Pressable>
                </View>
              </>
            )}
            <Field label={t('myName')} placeholder="Ex.: Franciely" value={name} onChangeText={setName} />
            <Pressable style={[ui.button, (busy || !name.trim()) && ui.disabled]} disabled={busy || !name.trim()} onPress={join}>
              <Text style={ui.buttonText}>{t('joinGroup')}</Text>
            </Pressable>
            <Pressable onPress={() => { setGuests(null); setClaim(null); setError(''); }}>
              <Text style={ui.link}>{t('back')}</Text>
            </Pressable>
          </>
        )}
        {!!error && <Text style={ui.error}>{error}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
