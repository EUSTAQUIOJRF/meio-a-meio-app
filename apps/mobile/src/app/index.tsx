import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, SafeAreaView, Text, View } from 'react-native';
import { Field } from '@/components/Field';
import { supabase } from '@/lib/supabase';
import { t } from '@/lib/i18n';
import { ui } from '@/lib/ui';

type Group = { id: string; name: string; base_currency: string };

export default function Home() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [me, setMe] = useState('');
  const [currency, setCurrency] = useState('BRL');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('groups').select('id,name,base_currency').order('created_at');
    if (e) setError(t('errGeneric'));
    else setGroups(data ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create() {
    setError('');
    const { error: e } = await supabase.rpc('create_group', {
      p_name: name.trim(), p_base_currency: currency.trim().toUpperCase(), p_my_name: me.trim(),
    });
    if (e) { setError(e.message.startsWith('INVALID') ? t('errInvalid') : t('errGeneric')); return; }
    setCreating(false); setName(''); setMe('');
    load();
  }

  if (creating)
    return (
      <SafeAreaView style={ui.screen}>
        <View style={ui.body}>
          <Text style={ui.title}>{t('newGroup')}</Text>
          <Field label={t('groupName')} placeholder="Ex.: Casa" value={name} onChangeText={setName} />
          <Field label={t('myName')} placeholder="Ex.: Eustáquio" value={me} onChangeText={setMe} />
          <Field label={t('currency')} placeholder="BRL" autoCapitalize="characters" autoCorrect={false} maxLength={3}
            value={currency} onChangeText={setCurrency} />
          <Pressable style={[ui.button, (!name.trim() || !me.trim() || currency.length !== 3) && ui.disabled]}
            disabled={!name.trim() || !me.trim() || currency.length !== 3} onPress={create}>
            <Text style={ui.buttonText}>{t('create')}</Text>
          </Pressable>
          <Pressable onPress={() => setCreating(false)}><Text style={ui.link}>{t('back')}</Text></Pressable>
          {!!error && <Text style={ui.error}>{error}</Text>}
        </View>
      </SafeAreaView>
    );

  return (
    <SafeAreaView style={ui.screen}>
      <View style={ui.list}>
        <Text style={ui.title}>{t('myGroups')}</Text>
        {groups === null ? <Text style={ui.hint}>{t('loading')}</Text> : (
          <FlatList data={groups} keyExtractor={(g) => g.id} contentContainerStyle={{ gap: 10 }}
            ListEmptyComponent={<Text style={ui.hint}>{t('noGroups')}</Text>}
            renderItem={({ item }) => (
              <Pressable style={ui.card} onPress={() => router.push(`/group/${item.id}`)}>
                <Text style={ui.cardTitle}>{item.name}</Text>
                <Text style={ui.cardSub}>{item.base_currency}</Text>
              </Pressable>
            )} />
        )}
        {!!error && <Text style={ui.error}>{error}</Text>}
        <Pressable style={ui.button} onPress={() => setCreating(true)}><Text style={ui.buttonText}>{t('newGroup')}</Text></Pressable>
        <Pressable onPress={() => router.push('/join')}><Text style={ui.link}>{t('joinWithCode')}</Text></Pressable>
        <Pressable onPress={() => supabase.auth.signOut()}><Text style={ui.link}>{t('signOut')}</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}
