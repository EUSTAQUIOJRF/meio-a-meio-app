# App (Expo / React Native)

Login por código de e-mail, lista de grupos e criação de grupo, ligados ao Supabase (`../../supabase`).
O núcleo financeiro vem de `../../packages/core`.

## Rodar

1. `cp .env.example .env` e preencha a URL e a chave **publishable** do projeto Supabase (nunca a `secret`).
2. `npm install`
3. `npx expo start` (precisa de build de desenvolvimento no aparelho, ver abaixo)

## Build de desenvolvimento no iPhone/Android (nuvem, plano grátis do EAS)

```
npm i -g eas-cli
eas login
eas init
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value <url> --environment development --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPABASE_KEY --value <publishable> --environment development --visibility plaintext
eas device:create          # iPhone: registra o aparelho (UDID) pelo link no Safari
eas build --profile development --platform ios
```

`eas.json` tem os perfis `development`, `preview` e `production`.
