import { useState } from 'react';
import { Pressable, SafeAreaView, Text, View } from 'react-native';
import { Field } from '@/components/Field';
import { supabase } from '@/lib/supabase';
import { t } from '@/lib/i18n';
import { ui } from '@/lib/ui';

export default function Login() {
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
    <SafeAreaView style={ui.screen}>
      <View style={ui.body}>
        <Text style={ui.title}>{t('appName')}</Text>
        {!sent ? (
          <>
            <Field label={t('email')} hint={t('emailHint')} placeholder="nome@email.com" autoCapitalize="none"
              autoCorrect={false} autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
            <Pressable style={[ui.button, busy && ui.disabled]} disabled={busy || !email.includes('@')} onPress={send}>
              <Text style={ui.buttonText}>{t('sendCode')}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={ui.hint}>{t('codeSent')}</Text>
            <Field label={t('code')} hint={t('codeHint')} placeholder="123456" keyboardType="number-pad" maxLength={10}
              autoComplete="one-time-code" value={code} onChangeText={setCode} />
            <Pressable style={[ui.button, busy && ui.disabled]} disabled={busy || code.trim().length < 6} onPress={verify}>
              <Text style={ui.buttonText}>{t('enter')}</Text>
            </Pressable>
            <Pressable onPress={() => { setSent(false); setCode(''); setError(''); }}>
              <Text style={ui.link}>{t('back')}</Text>
            </Pressable>
          </>
        )}
        {!!error && <Text style={ui.error}>{error}</Text>}
      </View>
    </SafeAreaView>
  );
}
