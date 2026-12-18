/** Código do convite: 16 caracteres. Mostrado em grupos de 4 para ler e digitar melhor. */
export const prettyCode = (code: string): string => (code.match(/.{1,4}/g) ?? []).join('-');

/** Aceita o código colado ou digitado com hífen, espaço ou maiúsculas. */
export const normalizeCode = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '');

import * as Linking from 'expo-linking';

/** Link que abre o app direto na tela de entrada com o código preenchido. */
export const inviteLink = (code: string): string =>
  __DEV__ ? Linking.createURL('join', { queryParams: { code } }) : `https://zeroazero.app.br/entrar/?code=${code}`;

/** Código vindo de um link aberto antes do login; usado depois que a pessoa entra. */
let pending: string | null = null;
export const setPendingInvite = (c: string | null): void => { pending = c; };
export const takePendingInvite = (): string | null => { const c = pending; pending = null; return c; };
