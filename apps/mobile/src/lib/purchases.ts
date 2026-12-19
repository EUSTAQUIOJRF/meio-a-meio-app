import { Platform } from 'react-native';

// Chaves públicas do RevenueCat (podem ir no app). Sem a chave da plataforma, as compras ficam desligadas
// e o app funciona normalmente (o plano continua vindo só do servidor).
const KEY = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
  : Platform.OS === 'android' ? process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY : undefined;

// TEMPORÁRIO: a biblioteca react-native-purchases está FORA do app por enquanto (o pod dela ainda não resolvia no build do iOS).
// Para religar: npm install react-native-purchases (versão que resolva no CocoaPods), trocar SDK_INSTALLED para true e
// descomentar o require em sdk().
const SDK_INSTALLED = false;

export const purchasesEnabled = SDK_INSTALLED && !!KEY && Platform.OS !== 'web';

export type Plan = { id: 'monthly' | 'annual'; priceString: string; price: number; pkg: unknown };

// O módulo só é carregado quando as compras estão ligadas (evita qualquer efeito na web/sem chave).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sdk(): any {
  // return require('react-native-purchases').default;
  throw new Error('react-native-purchases não instalado');
}

let configuredFor: string | null = null;

/** Liga o RevenueCat ao usuário do Supabase (o id do usuário é o "app user id"; o webhook usa esse id). */
export async function initPurchases(userId: string): Promise<void> {
  if (!purchasesEnabled || configuredFor === userId) return;
  try {
    const P = sdk();
    if (configuredFor === null) { P.configure({ apiKey: KEY, appUserID: userId }); }
    else await P.logIn(userId);
    configuredFor = userId;
  } catch { /* sem compras nesta sessão; o app segue normal */ }
}

export async function endPurchases(): Promise<void> {
  if (!purchasesEnabled || configuredFor === null) return;
  try { await sdk().logOut(); } catch { /* usuário já era anônimo */ }
  configuredFor = null;
}

export async function loadPlans(): Promise<Plan[]> {
  const o = await sdk().getOfferings();
  const pk: Array<{ packageType: string; product: { priceString: string; price: number } }> = o?.current?.availablePackages ?? [];
  const out: Plan[] = [];
  for (const p of pk) {
    const id = p.packageType === 'MONTHLY' ? 'monthly' : p.packageType === 'ANNUAL' ? 'annual' : null;
    if (id) out.push({ id, priceString: p.product.priceString, price: p.product.price, pkg: p });
  }
  return out.sort((a) => (a.id === 'monthly' ? -1 : 1));
}

/** Retorna 'ok' | 'cancelled'. Erros de verdade são lançados. */
export async function buy(plan: Plan): Promise<'ok' | 'cancelled'> {
  try { await sdk().purchasePackage(plan.pkg); return 'ok'; }
  catch (e) { if ((e as { userCancelled?: boolean })?.userCancelled) return 'cancelled'; throw e; }
}

export async function restore(): Promise<void> { await sdk().restorePurchases(); }
