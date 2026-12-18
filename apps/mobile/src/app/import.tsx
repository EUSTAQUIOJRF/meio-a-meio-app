import { Ionicons } from '@expo/vector-icons';
import { apportion, buildLegacyPlan, parseLegacyBackup, rateFromScaled, type LegacyPlan } from '@zeroazero/core';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Field } from '@/components/Field';
import { Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { useLang } from '@/lib/lang';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { t } from '@/lib/i18n';
import { formatDate } from '@/lib/money';
import { useTheme, useUi } from '@/lib/theme';

type Step = 'pick' | 'review' | 'running' | 'done';

export default function ImportLegacy() {
  const router = useRouter();
  const s = useUi();
  const { c } = useTheme();
  useLang();
  const { session } = useSession();
  const [step, setStep] = useState<Step>('pick');
  const [plan, setPlan] = useState<LegacyPlan | null>(null);
  const [me, setMe] = useState<'a' | 'b'>('a');
  const [groupName, setGroupName] = useState('Meio a Meio');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [gid, setGid] = useState('');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function pick() {
    setError('');
    const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    let text = '';
    try { text = Platform.OS === 'web' && a.file ? await a.file.text() : await (await fetch(a.uri)).text(); } catch { setError(t('importBadFile')); return; }
    const parsed = parseLegacyBackup(text);
    if (!parsed.ok) { setError(t('importBadFile')); return; }
    setPlan(buildLegacyPlan(parsed.backup)); setStep('review');
  }

  async function run() {
    if (!plan || !session) return;
    setStep('running'); setError('');
    const myName = plan.names[me];
    let group = '';
    try {
      const g = await supabase.rpc('create_group', { p_name: groupName.trim() || 'Meio a Meio', p_base_currency: plan.base, p_my_name: myName });
      if (g.error) throw g.error;
      group = g.data as string;
      const otherKey: 'a' | 'b' = me === 'a' ? 'b' : 'a';
      const og = await supabase.rpc('add_guest_member', { p_group: group, p_name: plan.names[otherKey] });
      if (og.error) throw og.error;
      const meRow = await supabase.from('group_members').select('id').eq('group_id', group).eq('user_id', session.user.id).single();
      if (meRow.error) throw meRow.error;
      const mid: Record<'a' | 'b', string> = { a: '', b: '' };
      mid[me] = meRow.data.id as string; mid[otherKey] = og.data as string;

      // categorias: reaproveita as que já existem pelo nome
      const have = await supabase.from('categories').select('id,name').eq('group_id', group);
      const catId = new Map<string, string>(((have.data ?? []) as { id: string; name: string }[]).map((x) => [x.name.toLowerCase(), x.id]));
      for (const cat of plan.categories) {
        if (catId.has(cat.name.toLowerCase())) continue;
        const r = await supabase.rpc('save_category', { p_group: group, p_id: null, p_name: cat.name, p_emoji: cat.emoji || null });
        if (r.error) throw r.error;
        catId.set(cat.name.toLowerCase(), r.data as string);
      }

      setProgress({ done: 0, total: plan.events.length });
      let n = 0;
      for (const ev of plan.events) {
        if (ev.kind === 'expense') {
          const rows = ev.rows.map((r) => {
            const parts = apportion(r.amount_base_minor, r.weights);
            return { amount_minor: r.amount_minor, amount_base_minor: r.amount_base_minor, spent_on: r.spent_on,
              shares: [{ member_id: mid.a, share_base_minor: parts[0]! }, { member_id: mid.b, share_base_minor: parts[1]! }] };
          });
          const r = await supabase.rpc('create_expense', {
            p_group: group, p_paid_by: mid[ev.paidBy], p_description: ev.description, p_currency: ev.currency,
            p_rate: rateFromScaled(ev.rateScaled), p_category: ev.category ? catId.get(ev.category.name.toLowerCase()) ?? null : null,
            p_notes: ev.notes, p_rows: rows,
          });
          if (r.error) throw r.error;
        } else {
          const r = await supabase.rpc('create_settlement', {
            p_group: group, p_from: mid[ev.from], p_to: mid[ev.to], p_amount_minor: ev.amount_minor, p_currency: ev.currency,
            p_rate: rateFromScaled(ev.rateScaled), p_amount_base_minor: ev.amount_base_minor, p_settled_on: ev.date,
          });
          if (r.error) throw r.error;
        }
        n++; setProgress({ done: n, total: plan.events.length });
      }
      setGid(group); setStep('done');
    } catch (e) {
      if (group) await supabase.rpc('delete_group', { p_group: group });
      setError(`${t('importFailed')}\n[${(e as { message?: string }).message ?? 'erro'}]`);
      setStep('review');
    }
  }

  if (step === 'running')
    return (
      <Screen center>
        <Text style={s.title}>{`${t('importRunning')} ${progress.done}/${progress.total}`}</Text>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: c.tile, overflow: 'hidden' }}>
          <View style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%`, height: 10, backgroundColor: c.accent }} />
        </View>
      </Screen>
    );

  if (step === 'done')
    return (
      <Screen center>
        <Text style={s.title}>{t('importDone')}</Text>
        <Pressable style={s.button} onPress={() => router.replace(`/group/${gid}`)}><Text style={s.buttonText}>{t('importOpenGroup')}</Text></Pressable>
      </Screen>
    );

  if (step === 'review' && plan) {
    const sm = plan.summary;
    return (
      <Screen>
        <Text style={s.title}>{t('importTitle')}</Text>
        <View style={[s.card, { gap: 6 }]}>
          <Text style={s.h2}>{t('importFound')}</Text>
          <Text style={s.text}>{`${sm.expenses} ${t('importExpenses')} · ${sm.installmentSeries} ${t('importSeries')} · ${sm.settlements} ${t('importSettles')}`}</Text>
          <Text style={s.hint}>{`${t('importSkipped')}: ${sm.deletedSkipped + sm.invalidSkipped}`}</Text>
          {sm.firstDate && <Text style={s.hint}>{`${t('importPeriod')}: ${formatDate(sm.firstDate)} → ${formatDate(sm.lastDate as string)}`}</Text>}
          <Text style={s.hint}>{`${t('importCurrencies')}: ${sm.currencies.join(', ') || plan.base}`}</Text>
        </View>
        {plan.invalid.length > 0 && (
          <View style={[s.card, { gap: 4 }]}>
            <Text style={s.h2}>{t('importIgnored')}</Text>
            {plan.invalid.slice(0, 12).map((x, i) => <Text key={i} style={s.hint}>{`${x.desc} · ${x.date} · ${x.amount} · ${x.reason}`}</Text>)}
          </View>
        )}
        <Text style={s.h2}>{t('importWho')}</Text>
        <View style={s.wrap}>
          <Pill label={plan.names.a} on={me === 'a'} onPress={() => setMe('a')} />
          <Pill label={plan.names.b} on={me === 'b'} onPress={() => setMe('b')} />
        </View>
        <Text style={s.hint}>{`${plan.names[me === 'a' ? 'b' : 'a']} ${t('importOther')}`}</Text>
        <Field label={t('groupName')} value={groupName} onChangeText={setGroupName} />
        <Text style={s.hint}>{t('importPremiumNote')}</Text>
        {!!error && <Text style={s.error}>{error}</Text>}
        <Pressable style={s.button} onPress={run}><Text style={s.buttonText}>{t('importGo')}</Text></Pressable>
        <Pressable onPress={() => { setPlan(null); setStep('pick'); }}><Text style={s.link}>{t('back')}</Text></Pressable>
      </Screen>
    );
  }

  return (
    <Screen>
      <Pressable onPress={back} style={{ alignSelf: 'flex-start', padding: 4 }}><Ionicons name="arrow-back" size={24} color={c.text} /></Pressable>
      <Text style={s.title}>{t('importTitle')}</Text>
      <Text style={s.text}>{t('importIntro')}</Text>
      {!!error && <Text style={s.error}>{error}</Text>}
      <Pressable style={s.button} onPress={pick}><Text style={s.buttonText}>{t('importPick')}</Text></Pressable>
    </Screen>
  );
}
