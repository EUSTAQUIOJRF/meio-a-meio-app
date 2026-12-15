import { getLocales } from 'expo-localization';

const dict = {
  'pt-BR': {
    appName: 'Meio a Meio',
    email: 'Seu e-mail',
    sendCode: 'Enviar código',
    code: 'Código de 6 dígitos',
    enter: 'Entrar',
    codeSent: 'Enviamos um código para o seu e-mail.',
    back: 'Voltar',
    myGroups: 'Meus grupos',
    noGroups: 'Você ainda não tem grupos.',
    newGroup: 'Novo grupo',
    groupName: 'Nome do grupo',
    myName: 'Seu nome no grupo',
    currency: 'Moeda principal (ex.: BRL)',
    create: 'Criar',
    signOut: 'Sair',
    loading: 'Carregando…',
    errGeneric: 'Algo deu errado. Tente de novo.',
    errCode: 'Código inválido ou expirado.',
    errEmail: 'Confira o e-mail digitado.',
    errInvalid: 'Confira os dados informados.',
  },
  en: {
    appName: 'Meio a Meio',
    email: 'Your email',
    sendCode: 'Send code',
    code: '6-digit code',
    enter: 'Sign in',
    codeSent: 'We sent a code to your email.',
    back: 'Back',
    myGroups: 'My groups',
    noGroups: 'You have no groups yet.',
    newGroup: 'New group',
    groupName: 'Group name',
    myName: 'Your name in the group',
    currency: 'Main currency (e.g. BRL)',
    create: 'Create',
    signOut: 'Sign out',
    loading: 'Loading…',
    errGeneric: 'Something went wrong. Please try again.',
    errCode: 'Invalid or expired code.',
    errEmail: 'Check the email address.',
    errInvalid: 'Check the information entered.',
  },
} as const;

export type Key = keyof (typeof dict)['pt-BR'];
const lang = getLocales()[0]?.languageCode === 'en' ? 'en' : 'pt-BR';
export const t = (k: Key): string => dict[lang][k];
