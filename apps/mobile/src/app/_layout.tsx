import { Stack, useGlobalSearchParams, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { endPurchases, initPurchases } from '@/lib/purchases';
import { setPendingInvite, takePendingInvite } from '@/lib/invite';
import { LangProvider } from '@/lib/lang';
import { SessionProvider, useSession } from '@/lib/session';
import { ThemeProvider, useTheme } from '@/lib/theme';

function Guard() {
  const { session, ready } = useSession();
  const { c, dark } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const params = useGlobalSearchParams<{ code?: string }>();
  const uid = session?.user.id;
  useEffect(() => { if (uid) initPurchases(uid); else if (ready) endPurchases(); }, [uid, ready]);
  useEffect(() => {
    if (!ready) return;
    const onLogin = segments[0] === 'login';
    if (!session && segments[0] === 'join' && params.code) setPendingInvite(String(params.code));
    if (!session && !onLogin) router.replace('/login');
    if (session && onLogin) {
      const code = takePendingInvite();
      if (code) router.replace({ pathname: '/join', params: { code } });
      else router.replace('/');
    }
  }, [ready, session, segments, router, params.code]);
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {!ready ? (
        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.bg }}><ActivityIndicator color={c.accent} /></View>
      ) : (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LangProvider>
        <SessionProvider>
          <Guard />
        </SessionProvider>
      </LangProvider>
    </ThemeProvider>
  );
}
