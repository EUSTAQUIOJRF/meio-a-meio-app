import { apportion, simplifyDebts } from '@zeroazero/core';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Share, Text, View } from 'react-native';
import { Field } from '@/components/Field';
import { currencySymbol, fmt, parseAmount, todayLocal } from '@/lib/money';
import { prettyCode } from '@/lib/invite';
import { supabase } from '@/lib/supabase';
import { t, type Key } from '@/lib/i18n';
import { ui } from '@/lib/ui';

type Member = { id: string; display_name: string };
type Expense = { id: string; description: string; amount_minor: number; paid_by: string; spent_on: string };
type Balance = { member_id: string; net_minor: number };

function errorKey(message: string): Key {
  if (message.startsWith('DAILY_LIMIT')) return 'errLimit';
  if (message.startsWith('PREMIUM_REQUIRED')) return 'errPremium';
  if (message.startsWith('INVALID')) return 'errInvalid';
  if (message.startsWith('NOT_FOUND')) return 'errNotFound';
  return 'errGeneric';
}

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('BRL');
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [guest, setGuest] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  // formulário de despesa
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [payer, setPayer] = useState('');
  const [among, setAmong] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [g, m, e, b] = await Promise.all([
      supabase.from('groups').select('name,base_currency').eq('id', id).single(),
      supabase.from('group_members').select('id,display_name').eq('group_id', id).order('seq'),
      supabase.from('expenses').select('id,description,amount_minor,paid_by,spent_on')
        .eq('group_id', id).is('deleted_at', null).order('spent_on', { ascending: false }).order('created_at', { ascending: false }),
      supabase.rpc('get_balances', { p_group: id }),
    ]);
    if (g.error || m.error || e.error || b.error) { setError(t('errGeneric')); return; }
    setName(g.data.name); setCurrency(g.data.base_currency);
    setMembers(m.data ?? []); setExpenses(e.data ?? []); setBalances(b.data ?? []);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const nameOf = (mid: string) => members.find((x) => x.id === mid)?.display_name ?? '?';

  function openForm() {
    setError(''); setDesc(''); setAmount('');
    setPayer(members[0]?.id ?? ''); setAmong(members.map((x) => x.id));
    setAdding(true);
  }

  async function saveExpense() {
    setError('');
    const total = parseAmount(amount);
    if (total === null) { setError(t('errAmount')); return; }
    if (among.length === 0) { setError(t('errPickPeople')); return; }
    // mantém a ordem de entrada dos membros: é ela que decide quem recebe o centavo que sobra
    const ordered = members.filter((x) => among.includes(x.id));
    const parts = apportion(total, ordered.map(() => 1));
    const { error: e } = await supabase.rpc('create_expense', {
      p_group: id, p_paid_by: payer, p_description: desc.trim(), p_currency: currency, p_rate: 1,
      p_category: null, p_notes: '',
      p_rows: [{
        amount_minor: total, amount_base_minor: total, spent_on: todayLocal(),
        shares: ordered.map((x, i) => ({ member_id: x.id, share_base_minor: parts[i] })),
      }],
    });
    if (e) { setError(t(errorKey(e.message))); return; }
    setAdding(false); load();
  }

  async function removeExpense(eid: string) {
    const { error: e } = await supabase.rpc('delete_expense', { p_id: eid });
    if (e) setError(t(errorKey(e.message))); else load();
  }

  async function addGuest() {
    const { error: e } = await supabase.rpc('add_guest_member', { p_group: id, p_name: guest.trim() });
    if (e) { setError(t(errorKey(e.message))); return; }
    setGuest(''); load();
  }

  async function makeInvite() {
    setError('');
    const { data, error: e } = await supabase.rpc('create_invite', { p_group: id });
    if (e) { setError(t(errorKey(e.message))); return; }
    setInviteCode(data);
  }

  async function shareInvite() {
    try { await Share.share({ message: `${t('inviteMsg')} ${prettyCode(inviteCode)}` }); } catch { /* usuário cancelou */ }
  }

  async function settle(from: string, to: string, amountMinor: number) {
    const { error: e } = await supabase.rpc('create_settlement', {
      p_group: id, p_from: from, p_to: to, p_amount_minor: amountMinor,
      p_currency: currency, p_rate: 1, p_amount_base_minor: amountMinor, p_settled_on: todayLocal(),
    });
    if (e) setError(t(errorKey(e.message))); else load();
  }

  const toggle = (mid: string) => setAmong((cur) => (cur.includes(mid) ? cur.filter((x) => x !== mid) : [...cur, mid]));
  const debts = simplifyDebts(Object.fromEntries(balances.map((b) => [b.member_id, Number(b.net_minor)])));

  if (adding)
    return (
      <SafeAreaView style={ui.screen}>
        <ScrollView contentContainerStyle={ui.list}>
          <Text style={ui.title}>{t('newExpense')}</Text>
          <Field label={t('description')} placeholder="Ex.: Mercado" value={desc} onChangeText={setDesc} />
          <Field label={`${t('amount')} (${currency})`} hint={t('amountHint')} prefix={currencySymbol(currency)}
            placeholder="0,00" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
          <Text style={ui.h2}>{t('paidBy')}</Text>
          <View style={ui.wrap}>
            {members.map((x) => (
              <Pressable key={x.id} style={[ui.chip, payer === x.id && ui.chipOn]} onPress={() => setPayer(x.id)}>
                <Text style={[ui.chipText, payer === x.id && ui.chipTextOn]}>{x.display_name}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={ui.h2}>{t('splitAmong')}</Text>
          <View style={ui.wrap}>
            {members.map((x) => (
              <Pressable key={x.id} style={[ui.chip, among.includes(x.id) && ui.chipOn]} onPress={() => toggle(x.id)}>
                <Text style={[ui.chipText, among.includes(x.id) && ui.chipTextOn]}>{x.display_name}</Text>
              </Pressable>
            ))}
          </View>
          {!!error && <Text style={ui.error}>{error}</Text>}
          <Pressable style={[ui.button, !desc.trim() && ui.disabled]} disabled={!desc.trim()} onPress={saveExpense}>
            <Text style={ui.buttonText}>{t('save')}</Text>
          </Pressable>
          <Pressable onPress={() => { setAdding(false); setError(''); }}><Text style={ui.link}>{t('cancel')}</Text></Pressable>
        </ScrollView>
      </SafeAreaView>
    );

  return (
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={ui.list}>
        <Pressable onPress={() => router.back()}><Text style={ui.link}>← {t('back')}</Text></Pressable>
        <Text style={ui.title}>{name}</Text>

        <Pressable style={ui.button} onPress={openForm}><Text style={ui.buttonText}>{t('newExpense')}</Text></Pressable>
        {!!error && <Text style={ui.error}>{error}</Text>}

        <Text style={ui.h2}>{t('balances')}</Text>
        {balances.map((b) => (
          <View key={b.member_id} style={ui.row}>
            <Text>{nameOf(b.member_id)}</Text>
            <Text style={Number(b.net_minor) >= 0 ? ui.pos : ui.neg}>{fmt(Number(b.net_minor), currency)}</Text>
          </View>
        ))}
        {debts.length === 0 ? (
          expenses.length > 0 ? (
            <View style={ui.celebrate}>
              <Text style={ui.celebrateTitle}>{t('allSettled')}</Text>
              <Text style={ui.celebrateSub}>{t('allSettledSub')}</Text>
            </View>
          ) : null
        ) : debts.map((d, i) => (
          <View key={i} style={[ui.card, ui.row]}>
            <Text style={{ flex: 1 }}>{nameOf(d.from)} {t('owes')} {fmt(d.amountMinor, currency)} {t('to')} {nameOf(d.to)}</Text>
            <Pressable style={ui.chip} onPress={() => settle(d.from, d.to, d.amountMinor)}><Text style={ui.chipText}>{t('settle')}</Text></Pressable>
          </View>
        ))}

        <Text style={ui.h2}>{t('expenses')}</Text>
        {expenses.length === 0 && <Text style={ui.hint}>{t('noExpenses')}</Text>}
        {expenses.map((x) => (
          <View key={x.id} style={[ui.card, ui.row]}>
            <View style={{ flex: 1 }}>
              <Text style={ui.cardTitle}>{x.description}</Text>
              <Text style={ui.cardSub}>{x.spent_on} · {t('paidByShort')} {nameOf(x.paid_by)}</Text>
            </View>
            <Text style={ui.cardTitle}>{fmt(Number(x.amount_minor), currency)}</Text>
            <Pressable onPress={() => removeExpense(x.id)}><Text style={ui.error}>✕</Text></Pressable>
          </View>
        ))}

        <Text style={ui.h2}>{t('members')}</Text>
        <View style={ui.wrap}>
          {members.map((x) => <View key={x.id} style={ui.chip}><Text style={ui.chipText}>{x.display_name}</Text></View>)}
        </View>
        <Text style={ui.hint}>{t('addMember')}</Text>
        <View style={[ui.row, { alignItems: 'flex-end' }]}>
          <View style={{ flex: 1 }}>
            <Field label={t('memberName')} placeholder="Ex.: Franciely" value={guest} onChangeText={setGuest} />
          </View>
          <Pressable style={[ui.button, !guest.trim() && ui.disabled]} disabled={!guest.trim()} onPress={addGuest}>
            <Text style={ui.buttonText}>{t('add')}</Text>
          </Pressable>
        </View>

        <Text style={ui.h2}>{t('invite')}</Text>
        {!inviteCode ? (
          <>
            <Text style={ui.hint}>{t('inviteHelp')}</Text>
            <Pressable style={ui.button} onPress={makeInvite}><Text style={ui.buttonText}>{t('invite')}</Text></Pressable>
          </>
        ) : (
          <View style={ui.card}>
            <Text selectable style={ui.code}>{prettyCode(inviteCode)}</Text>
            <Text style={ui.hint}>{t('inviteValid')}</Text>
            <Pressable style={[ui.button, { marginTop: 10 }]} onPress={shareInvite}><Text style={ui.buttonText}>{t('inviteShare')}</Text></Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
