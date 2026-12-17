import { simplifyDebts } from '@zeroazero/core';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Share, Text, TextInput, View } from 'react-native';
import { ExpenseForm, type ExpenseDraft } from '@/components/ExpenseForm';
import { Field } from '@/components/Field';
import { Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { ZeroLogo } from '@/components/ZeroLogo';
import { categoryUi } from '@/lib/categories';
import { prettyCode } from '@/lib/invite';
import { fmt, formatDate, todayLocal } from '@/lib/money';
import { useLang } from '@/lib/lang';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { t, type Key } from '@/lib/i18n';
import { useTheme, useUi } from '@/lib/theme';

type Member = { id: string; display_name: string; user_id: string | null };
type Share_ = { member_id: string; share_base_minor: number };
type Expense = {
  id: string; description: string; amount_minor: number; amount_base_minor: number;
  paid_by: string; spent_on: string; category_id: string | null; notes: string; version: number;
  expense_shares: Share_[];
};
type Category = { id: string; name: string };
type Balance = { member_id: string; net_minor: number };
type Tab = 'expenses' | 'balances' | 'members';

function errorKey(message: string): Key {
  if (message.startsWith('DAILY_LIMIT')) return 'errLimit';
  if (message.startsWith('PREMIUM_REQUIRED')) return 'errPremium';
  if (message.startsWith('INVALID')) return 'errInvalid';
  if (message.startsWith('NOT_FOUND')) return 'errNotFound';
  if (message.startsWith('CONFLICT')) return 'errConflict';
  return 'errGeneric';
}

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session } = useSession();
  const s = useUi();
  useLang();
  const { c } = useTheme();

  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('BRL');
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('expenses');
  const [query, setQuery] = useState('');
  const [guest, setGuest] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  // telas de despesa
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [detail, setDetail] = useState<Expense | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [usage, setUsage] = useState<{ used_today: number; daily_limit: number | null } | null>(null);

  const load = useCallback(async () => {
    const [g, m, e, b, cats] = await Promise.all([
      supabase.from('groups').select('name,base_currency').eq('id', id).single(),
      supabase.from('group_members').select('id,display_name,user_id').eq('group_id', id).order('seq'),
      supabase.from('expenses')
        .select('id,description,amount_minor,amount_base_minor,paid_by,spent_on,category_id,notes,version,expense_shares(member_id,share_base_minor)')
        .eq('group_id', id).is('deleted_at', null).order('spent_on', { ascending: false }).order('created_at', { ascending: false }),
      supabase.rpc('get_balances', { p_group: id }),
      supabase.from('categories').select('id,name').eq('group_id', id),
    ]);
    if (g.error || m.error || e.error || b.error || cats.error) { setError(t('errGeneric')); return; }
    setName(g.data.name); setCurrency(g.data.base_currency);
    setMembers(m.data ?? []); setExpenses((e.data as unknown as Expense[]) ?? []); setBalances(b.data ?? []);
    const order = ['groceries', 'home', 'transport', 'food', 'leisure', 'health', 'travel', 'other'];
    setCategories((cats.data ?? []).slice().sort((x, y) => (order.indexOf(x.name) + 99) % 99 - (order.indexOf(y.name) + 99) % 99));
    setDetail((cur) => (cur ? ((e.data as unknown as Expense[]) ?? []).find((x) => x.id === cur.id) ?? null : null));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const me = members.find((x) => x.user_id === session?.user.id);
  const nameOf = (mid: string) => (mid === me?.id ? t('you') : members.find((x) => x.id === mid)?.display_name ?? '?');
  const net = Object.fromEntries(balances.map((b) => [b.member_id, Number(b.net_minor)]));
  const debts = simplifyDebts(net);
  const myNet = me ? net[me.id] ?? 0 : 0;

  async function openForm() {
    setError('');
    setAdding(true);
    const { data } = await supabase.rpc('my_usage');
    if (data) setUsage(data);
  }

  async function submitExpense(d: ExpenseDraft): Promise<string> {
    const row = {
      amount_minor: d.amountMinor, amount_base_minor: d.amountMinor, spent_on: d.spentOn,
      shares: d.shares,
    };
    const { error: e } = editing
      ? await supabase.rpc('update_expense', {
          p_id: editing.id, p_expected_version: editing.version, p_paid_by: d.paidBy, p_description: d.description,
          p_currency: currency, p_rate: 1, p_category: d.categoryId, p_notes: editing.notes ?? '', p_row: row,
        })
      : await supabase.rpc('create_expense', {
          p_group: id, p_paid_by: d.paidBy, p_description: d.description, p_currency: currency, p_rate: 1,
          p_category: d.categoryId, p_notes: '', p_rows: [row],
        });
    if (e) {
      if (e.message.startsWith('CONFLICT')) { setEditing(null); load(); }
      return t(errorKey(e.message));
    }
    setAdding(false); setEditing(null); setTab('expenses'); load();
    return '';
  }

  async function removeExpense(eid: string) {
    const { error: e } = await supabase.rpc('delete_expense', { p_id: eid });
    setConfirmDel(false); setDetail(null);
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
    try { await Share.share({ message: `${t('inviteMsg')} ${prettyCode(inviteCode)}` }); } catch { /* cancelou */ }
  }

  async function settle(from: string, to: string, amountMinor: number) {
    const { error: e } = await supabase.rpc('create_settlement', {
      p_group: id, p_from: from, p_to: to, p_amount_minor: amountMinor,
      p_currency: currency, p_rate: 1, p_amount_base_minor: amountMinor, p_settled_on: todayLocal(),
    });
    if (e) setError(t(errorKey(e.message))); else load();
  }

  // ---------- nova despesa / editar ----------
  if (adding || editing) {
    const initial: ExpenseDraft | undefined = editing ? {
      description: editing.description, amountMinor: Number(editing.amount_base_minor), paidBy: editing.paid_by,
      categoryId: editing.category_id, spentOn: editing.spent_on,
      shares: editing.expense_shares.map((x) => ({ member_id: x.member_id, share_base_minor: Number(x.share_base_minor) })),
    } : undefined;
    return (
      <ExpenseForm key={editing?.id ?? 'new'} title={editing ? t('editExpense') : t('newExpense')} members={members} me={me}
        currency={currency} categories={categories} initial={initial}
        usageNote={!editing && usage && usage.daily_limit !== null ? `${t('usageToday')}: ${usage.used_today} ${t('usageOf')} ${usage.daily_limit} ${t('usageFree')}` : undefined}
        onSubmit={submitExpense} onCancel={() => { setAdding(false); setEditing(null); setError(''); }} />
    );
  }

  // ---------- detalhe da despesa ----------
  if (detail) {
    const cat = categoryUi(categories.find((x) => x.id === detail.category_id)?.name);
    const parts = members.map((m) => ({ m, v: Number(detail.expense_shares.find((x) => x.member_id === m.id)?.share_base_minor ?? 0) })).filter((x) => x.v > 0);
    return (
      <Screen>
        <View style={s.between}>
          <Pressable onPress={() => { setDetail(null); setConfirmDel(false); }} hitSlop={12}><Ionicons name="arrow-back" size={24} color={c.text} /></Pressable>
          <Text style={s.cardTitle}>{t('details')}</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={s.row}>
          <View style={[s.tile, { width: 52, height: 52, borderRadius: 16 }]}><Ionicons name={cat.icon} size={26} color={c.accent} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.h1}>{detail.description}</Text>
            {!!cat.label && <Text style={s.hint}>{cat.label}</Text>}
          </View>
        </View>
        <Text style={{ fontSize: 36, fontWeight: '800', color: c.text }}>{fmt(Number(detail.amount_minor), currency)}</Text>
        <Text style={s.hint}>{`${nameOf(detail.paid_by)} · ${t('paidOn')} ${formatDate(detail.spent_on)}`}</Text>
        <Text style={s.h2}>{t('whoPays')}</Text>
        {parts.map(({ m, v }) => (
          <View key={m.id} style={[s.card, s.between]}>
            <Text style={s.text}>{m.id === me?.id ? t('you') : m.display_name}</Text>
            <Text style={s.cardTitle}>{fmt(v, currency)}</Text>
          </View>
        ))}
        {!!error && <Text style={s.error}>{error}</Text>}
        <Pressable style={s.button} onPress={() => { setError(''); setEditing(detail); }}><Text style={s.buttonText}>{t('edit')}</Text></Pressable>
        {!confirmDel ? (
          <Pressable onPress={() => setConfirmDel(true)}><Text style={[s.link, { color: c.neg }]}>{t('remove')}</Text></Pressable>
        ) : (
          <View style={[s.card, { borderColor: c.neg, gap: 10 }]}>
            <Text style={s.cardTitle}>{t('confirmDelete')}</Text>
            <View style={s.row}>
              <Pressable style={[s.pill, { borderColor: c.neg }]} onPress={() => removeExpense(detail.id)}><Text style={[s.pillText, { color: c.neg }]}>{t('yesDelete')}</Text></Pressable>
              <Pill label={t('cancel')} onPress={() => setConfirmDel(false)} />
            </View>
          </View>
        )}
      </Screen>
    );
  }

  // ---------- grupo ----------
  const q = query.trim().toLowerCase();
  const shown = q ? expenses.filter((x) => x.description.toLowerCase().includes(q)) : expenses;
  const settled = expenses.length > 0 && debts.length === 0;

  function effect(x: Expense): { label: string; value: number; style: object } {
    if (!me) return { label: '', value: 0, style: s.text };
    const mine = x.expense_shares.find((sh) => sh.member_id === me.id)?.share_base_minor ?? 0;
    if (x.paid_by === me.id) return { label: t('lent'), value: Number(x.amount_base_minor) - Number(mine), style: s.pos };
    if (mine > 0) return { label: t('borrowed'), value: Number(mine), style: s.neg };
    return { label: t('notInvolved'), value: 0, style: s.hint };
  }

  const fab = (
    <Pressable style={s.fab} onPress={openForm} accessibilityLabel={t('newExpense')}>
      <Ionicons name="add" size={32} color={c.onAccent} />
    </Pressable>
  );

  return (
    <Screen footer={fab}>
      <View style={s.between}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Ionicons name="arrow-back" size={24} color={c.text} /></Pressable>
        <Pressable onPress={() => setTab('members')} hitSlop={12}><Ionicons name="person-add-outline" size={22} color={c.accent} /></Pressable>
      </View>

      <View style={s.row}>
        <View style={[s.tile, { width: 52, height: 52, borderRadius: 16, backgroundColor: c.amber }]}><Ionicons name="home" size={26} color={c.onAmber} /></View>
        <View style={{ flex: 1 }}><Text style={s.h1}>{name}</Text><Text style={s.hint}>{`${members.length} · ${currency}`}</Text></View>
      </View>

      {settled ? (
        <View style={[s.card, { alignItems: 'center', paddingVertical: 20, borderColor: c.accent }]}>
          <ZeroLogo width={150} />
          <Text style={{ color: c.accent, fontSize: 30, fontWeight: '800', marginTop: 8, textAlign: 'center' }}>{t('allSettled')}</Text>
          <Text style={{ color: c.amber, fontSize: 24, fontWeight: '800', textAlign: 'center' }}>{t('allSettledSub')}</Text>
          <Text style={[s.hint, { marginTop: 8, textAlign: 'center' }]}>{`${t('nobodyOwes')} ${name}.`}</Text>
        </View>
      ) : expenses.length > 0 ? (
        <View style={[s.card, { borderColor: c.accent }]}>
          <Text style={s.hint}>{myNet >= 0 ? t('youReceive') : t('youOwe')}</Text>
          <Text style={{ fontSize: 34, fontWeight: '800', color: myNet >= 0 ? c.pos : c.neg }}>{fmt(Math.abs(myNet), currency)}</Text>
          {debts.filter((d) => d.to === me?.id || d.from === me?.id).map((d, i) => (
            <Text key={i} style={s.hint}>{d.to === me?.id ? `${nameOf(d.from)} ${t('owes')} ${fmt(d.amountMinor, currency)}` : `${t('owes')} ${fmt(d.amountMinor, currency)} ${t('to')} ${nameOf(d.to)}`}</Text>
          ))}
          <View style={{ alignItems: 'flex-end', marginTop: 4 }}><Pill amber label={t('settle')} onPress={() => setTab('balances')} /></View>
        </View>
      ) : null}

      <View style={s.wrap}>
        <Pill label={t('expenses')} on={tab === 'expenses'} onPress={() => setTab('expenses')} />
        <Pill label={t('balances')} on={tab === 'balances'} onPress={() => setTab('balances')} />
        <Pill label={t('members')} on={tab === 'members'} onPress={() => setTab('members')} />
      </View>
      {!!error && <Text style={s.error}>{error}</Text>}

      {tab === 'expenses' && (
        <>
          <View style={s.inputRow}>
            <Ionicons name="search" size={18} color={c.muted} style={{ marginLeft: 12 }} />
            <TextInput style={s.input} placeholder={t('search')} placeholderTextColor={c.muted} selectionColor={c.accent} value={query} onChangeText={setQuery} />
          </View>
          {shown.length === 0 && <Text style={s.hint}>{t('noExpenses')}</Text>}
          {shown.map((x) => {
            const ef = effect(x);
            const cat = categoryUi(categories.find((k) => k.id === x.category_id)?.name);
            return (
              <Pressable key={x.id} style={[s.card, s.row]} onPress={() => { setError(''); setConfirmDel(false); setDetail(x); }}>
                <View style={s.tile}><Ionicons name={cat.icon} size={20} color={c.accent} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardTitle}>{x.description}</Text>
                  <Text style={s.cardSub}>{`${formatDate(x.spent_on).slice(0, 5)} · ${nameOf(x.paid_by)} · ${fmt(Number(x.amount_minor), currency)}`}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[s.hint, { fontSize: 11 }]}>{ef.label}</Text>
                  {ef.value > 0 && <Text style={ef.style}>{fmt(ef.value, currency)}</Text>}
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.muted} />
              </Pressable>
            );
          })}
          <View style={{ height: 80 }} />
        </>
      )}

      {tab === 'balances' && (
        <>
          {members.map((m) => (
            <View key={m.id} style={[s.card, s.between]}>
              <Text style={s.cardTitle}>{m.id === me?.id ? t('you') : m.display_name}</Text>
              <Text style={(net[m.id] ?? 0) >= 0 ? s.pos : s.neg}>{fmt(net[m.id] ?? 0, currency)}</Text>
            </View>
          ))}
          {debts.map((d, i) => (
            <View key={i} style={[s.card, s.between]}>
              <Text style={[s.text, { flex: 1 }]}>{`${nameOf(d.from)} ${t('owes')} ${fmt(d.amountMinor, currency)} ${t('to')} ${nameOf(d.to)}`}</Text>
              <Pill amber label={t('settle')} onPress={() => settle(d.from, d.to, d.amountMinor)} />
            </View>
          ))}
          {debts.length === 0 && <Text style={s.hint}>{`${t('nobodyOwes')} ${name}.`}</Text>}
          <View style={{ height: 80 }} />
        </>
      )}

      {tab === 'members' && (
        <>
          <View style={s.wrap}>{members.map((m) => <View key={m.id} style={s.pill}><Text style={s.pillText}>{m.display_name}</Text></View>)}</View>
          <Text style={s.hint}>{t('addMember')}</Text>
          <Field label={t('memberName')} placeholder={`${t('eg')} Franciely`} value={guest} onChangeText={setGuest} />
          <Pressable style={[s.button, !guest.trim() && s.disabled]} disabled={!guest.trim()} onPress={addGuest}><Text style={s.buttonText}>{t('add')}</Text></Pressable>

          <Text style={s.h2}>{t('invite')}</Text>
          {!inviteCode ? (
            <>
              <Text style={s.hint}>{t('inviteHelp')}</Text>
              <Pressable style={s.button} onPress={makeInvite}><Text style={s.buttonText}>{t('invite')}</Text></Pressable>
            </>
          ) : (
            <View style={s.card}>
              <Text selectable style={s.code}>{prettyCode(inviteCode)}</Text>
              <Text style={s.hint}>{t('inviteValid')}</Text>
              <Pressable style={[s.button, { marginTop: 10 }]} onPress={shareInvite}><Text style={s.buttonText}>{t('inviteShare')}</Text></Pressable>
            </View>
          )}
          <View style={{ height: 80 }} />
        </>
      )}
    </Screen>
  );
}
