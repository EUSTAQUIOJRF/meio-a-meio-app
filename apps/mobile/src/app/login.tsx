import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Field } from '@/components/Field';
import { LanguagePills } from '@/components/LanguagePills';
import { Screen } from '@/components/Screen';
import { ZeroLogo } from '@/components/ZeroLogo';
import { useLang } from '@/lib/lang';
import { supabase } from '@/lib/supabase';
import { t } from '@/lib/i18n';
import { Pill } from '@/components/Pill';
import { useTheme, useUi } from '@/lib/theme';

export default function Login() {
  const s = useUi();
  const { mode, setMode } = useTheme();
  useLang();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    setBusy(true); setError('');
    const { error: e } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setBusy(false);
    if (e) setError(e.status === 400 || e.status === 422 ? t('errEmail') : t('errGeneric'));
    else setSent(true);
  }

  async function verify() {
    setBusy(true); setError('');
    const { error: e } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (e) setError(t('errCode'));
    // sucesso: o guard em _layout leva para a tela inicial
  }

  return (
    <Screen center>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <LanguagePills />
        <View style={[s.wrap, { justifyContent: 'center' }]}>
          <Pill label={t('themeSystem')} on={mode === 'system'} onPress={() => setMode('system')} />
          <Pill label={t('themeLight')} on={mode === 'light'} onPress={() => setMode('light')} />
          <Pill label={t('themeDark')} on={mode === 'dark'} onPress={() => setMode('dark')} />
        </View>
      </View>
      <View style={{ alignItems: 'center', marginBottom: 8, gap: 6 }}>
        <ZeroLogo width={170} />
        <Text style={s.title}>{t('appName')}</Text>
      </View>
      {!sent ? (
        <>
          <Field label={t('email')} hint={t('emailHint')} placeholder="nome@email.com" autoCapitalize="none"
            autoCorrect={false} autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <Pressable style={[s.button, (busy || !email.includes('@')) && s.disabled]} disabled={busy || !email.includes('@')} onPress={send}>
            <Text style={s.buttonText}>{t('sendCode')}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={s.hint}>{t('codeSent')}</Text>
          <Field label={t('code')} hint={t('codeHint')} placeholder="123456" keyboardType="number-pad" maxLength={10}
            autoComplete="one-time-code" value={code} onChangeText={setCode} />
          <Pressable style={[s.button, (busy || code.trim().length < 6) && s.disabled]} disabled={busy || code.trim().length < 6} onPress={verify}>
            <Text style={s.buttonText}>{t('enter')}</Text>
          </Pressable>
          <Pressable onPress={() => { setSent(false); setCode(''); setError(''); }}><Text style={s.link}>{t('back')}</Text></Pressable>
        </>
      )}
      {!!error && <Text style={s.error}>{error}</Text>}
    </Screen>
  );
}
