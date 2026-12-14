# Meio a Meio — desenho do produto

**Status:** rascunho 1, para sua revisão. Nada aqui está fechado.
**Legenda:** ✅ **Decidido** = veio de você. 💡 **Proposta** = suposição minha, para você aceitar, mudar ou recusar. ❓ **Em aberto** = precisa da sua decisão (lista na seção 11).

## 0. O que já foi decidido

- ✅ O app novo é **gratuito para baixar**, com **até 2 lançamentos por dia** no plano grátis.
- ✅ O **plano premium** libera todos os recursos que o app atual já tem e alguns novos, no estilo do Splitwise.
- ✅ O casal continua usando o **app atual (PWA)** enquanto o produto novo é construído. O PWA fica no repositório `meio-a-meio` e só recebe correções.
- ✅ Build na nuvem com **Expo / EAS**. Desenvolvimento no Windows durante a semana e no Mac aos fins de semana. A conta Apple Developer já existe.
- ✅ O **nome** ainda depende da pesquisa de marca (seção 9).

## 1. Visão

Um app para **dividir despesas em grupos** (casal, república, viagem, amigos) com saldos claros, acerto simples e várias moedas, feito para o Brasil e em português.

💡 Diferenciais possíveis, a validar antes de prometer na loja:

- **Pensado no Brasil**: parcelas mensais de compras no cartão (o app atual já faz) e acerto via Pix.
- **Simplicidade**: poucas telas, saldo sempre visível.
- **Funciona offline** e sincroniza sozinho.

A lista de recursos de concorrentes (Splitwise e outros) deve ser conferida **direto no app e no site deles** antes de fechar o que é premium. Evitamos copiar nome, visual e ícones.

## 2. Público

Primeiro, casais. Depois, grupos pequenos (viagens, repúblicas, amigos). 💡 O produto já nasce com **grupos de N pessoas**, mesmo que o primeiro uso seja de duas.

## 3. Grátis × Premium

✅ Limite do grátis: **2 lançamentos por dia**. O resto da tabela é 💡 proposta minha.

| Recurso | Grátis | Premium |
|---|---|---|
| Lançar despesas | 2 por dia | Sem limite |
| Formas de dividir (meio a meio, %, valores, integral) | ✅ | ✅ |
| Saldo e acerto de contas | ✅ | ✅ |
| Grupos e pessoas | ✅ | ✅ |
| Histórico completo | ✅ | ✅ |
| Parcelas mensais | — | ✅ |
| Várias moedas com cotação automática | — | ✅ |
| Busca avançada | — | ✅ |
| Resumo por segmento e gráficos | — | ✅ |
| Segmentos personalizados | — | ✅ |
| Exportar planilha (CSV) | — | ✅ |
| Lembretes e notificações | — | ✅ |
| Novos (a definir): comprovante em foto, lembrete de dívida, recorrência de despesas fixas | — | ✅ |

### Regras do limite diário

Cada linha é 💡 proposta e precisa da sua decisão:

1. **O que conta:** cada despesa criada. Um parcelamento (por exemplo 3x) conta **1**. Editar e excluir não contam. Acertos de contas **não contam**, para ninguém ficar impedido de quitar uma dívida.
2. **De quem é o limite:** de cada **usuário** (quem lança), não do grupo.
3. **O que é "dia":** meia-noite no fuso do perfil do usuário.
4. **Quem decide:** o **servidor**. O app mostra o contador, mas a regra é aplicada no banco, porque a do celular pode ser burlada.
5. **Offline:** o app deixa lançar sem internet. Ao sincronizar, se passar do limite, o lançamento fica "pendente de plano" e o usuário vê o convite para assinar. Nada é apagado.
6. **Exigências da loja:** botão "Restaurar compras" e termos claros no paywall (preço, período, renovação automática).

## 4. Preço e comissão

❓ Valores, mensal/anual/vitalício e teste grátis: **a definir** depois de comparar com os concorrentes.

Comissão da Apple no Brasil (mudou em junho de 2026, **confirmar no App Store Connect antes de precificar**):

- Desde 18/06/2026, apps na App Store no Brasil podem oferecer **métodos de pagamento alternativos** e **links para um site** para concluir a compra. A Apple não faz reembolso nesses casos.
- A comissão foi reduzida para **10% para a grande maioria dos desenvolvedores**, incluindo os do Programa de Pequenas Empresas.
- Usando o sistema de compras da Apple, há ainda uma **taxa de processamento de 5%**, segundo a imprensa.

Fontes: [Apple Brasil](https://www.apple.com/br/newsroom/2026/06/apple-announces-changes-to-ios-in-brazil/), [Jornal de Brasília](https://jornaldebrasilia.com.br/noticias/economia/apple-libera-sistema-de-pagamentos-em-aplicativos-no-brasil-apos-acordo-com-o-cade/), [TecMundo](https://www.tecmundo.com.br/mercado/413975-apple-oficializa-lojas-externas-no-brasil-e-outros-meios-de-pagamento-na-app-store.htm).

💡 Começar com o **sistema de compras da Apple** (mais simples, com restauração e reembolso tratados por ela) e reavaliar o pagamento alternativo quando houver receita.

## 5. Modelo de dados (Postgres no Supabase)

Rascunho conceitual. O SQL de verdade vem na fase 1.

**Dinheiro:** todo valor é guardado em **centavos inteiros** (`bigint`), nunca em decimal. 💡 Regra do centavo que sobra: o resto da divisão é distribuído **um centavo por vez**, na ordem fixa de entrada dos membros no grupo. A regra é a mesma no app e no servidor e tem teste. Isso corrige o "meio centavo" do app atual (ver `spec/regras-do-app-atual.md`, seção 8).

| Tabela | Para que serve | Campos principais |
|---|---|---|
| `profiles` | Dados do usuário | id (igual ao do login), nome, moeda padrão, idioma, **fuso** |
| `groups` | Um grupo de pessoas | id, nome, **moeda principal**, criado por |
| `group_members` | Quem está no grupo | grupo, usuário (pode ser vazio para "convidado sem conta"), nome de exibição, papel |
| `expenses` | Uma despesa | grupo, descrição, valor em centavos, moeda, **cotação** na data, data, segmento, observação, série de parcelas, criado por, `version`, excluído em |
| `expense_payments` | **Quem pagou** quanto | despesa, membro, centavos |
| `expense_shares` | **Quem consumiu** quanto | despesa, membro, centavos |
| `settlements` | Acertos entre duas pessoas | grupo, de, para, centavos, moeda, cotação, data |
| `categories` | Segmentos | grupo, nome, emoji |
| `entitlements` | Plano do usuário | usuário, plano, origem (Apple), validade. **Só o servidor escreve** |
| `usage_daily` | Contador do limite grátis | usuário, dia, quantidade |

Decisões embutidas:

- **Pagamentos e consumos em linhas separadas** permitem, no futuro, várias pessoas pagando a mesma despesa, sem migrar o banco. A tela inicial mostra um pagador só, como hoje.
- **Saldo de cada membro** = tudo o que pagou − tudo o que consumiu ± acertos, na moeda principal do grupo, usando a cotação gravada em cada lançamento (igual ao app atual).
- **Acerto** é sempre entre duas pessoas. 💡 O "quem paga quem" mínimo do grupo (simplificar dívidas) entra depois do MVP.
- **Segurança por linha (RLS):** um usuário só enxerga e altera grupos de que é membro. **Escritas** passam por funções do servidor (`create_expense` etc.), que validam plano, limite diário e permissões. O app nunca recebe chave secreta.
- ❓ **Convidados sem conta** (membro que existe só pelo nome): sim ou não? Facilita o uso, mas é mais uma regra para reivindicar a conta depois.

## 6. Arquitetura

💡 Escolhas iniciais, revisáveis:

- **App:** Expo (React Native) + TypeScript, com navegação por arquivos (Expo Router). Interface **nativa**, não uma página web empacotada.
- **Regras financeiras:** um pacote TypeScript puro (`packages/core`), sem tela, testado com `spec/golden-vectors.json`. É a parte mais cara de errar, então fica isolada.
- **Banco e login:** Supabase (Postgres, Auth, RLS, Edge Functions). Login com **Apple** e **e-mail**. Google é opcional. Se houver login de terceiros, checar a regra vigente da Apple sobre oferecer "Entrar com a Apple".
- **Offline:** banco local no aparelho (SQLite) com fila de envio. 💡 Primeiro uma versão simples (a última edição vale por linha, como hoje, mas com número de versão para detectar conflito).
- **Assinaturas:** compras dentro do app pela Apple, validadas por um serviço intermediário (por exemplo RevenueCat) ou direto no servidor. Um webhook grava em `entitlements`.
- **Câmbio:** hoje o app usa serviços gratuitos. Para produção, conferir os termos de uso comerciais e escolher um provedor com garantia.
- **Notificações:** `expo-notifications` com o serviço de push da Apple.
- **Builds:** EAS Build e EAS Submit na nuvem, direto do Windows. GitHub Actions para testes automáticos.
- **Ambientes:** pelo menos um projeto Supabase de **desenvolvimento** e um de **produção**.
- **Testes:** unitários do núcleo financeiro, testes de RLS no banco e, mais tarde, testes de tela.

Estrutura sugerida do repositório:

```
app/              Expo (telas)
packages/core/    regras de divisão, saldo, moedas e parcelas (TypeScript puro)
supabase/         migrations, funções e testes do banco
docs/             este documento e outros
spec/             regras do app atual e casos de teste
tools/            scripts de apoio
```

## 7. Segurança e privacidade (LGPD)

- **Dados tratados:** e-mail, nome, e descrições e valores de despesas (que revelam hábitos). Não guardamos dados de cartão nem de banco.
- **Obrigatório para publicar:** política de privacidade, termos de uso, **exclusão de conta dentro do app** e exportação dos dados do usuário.
- **Técnico:** RLS em todas as tabelas, validação no servidor, nenhuma chave secreta no app, comunicação criptografada, logs sem valores financeiros e backups do banco.
- 💡 Falar com um advogado ou especialista em LGPD antes do lançamento público para revisar política e termos.

## 8. Checklist da App Store

Conferir contra as **diretrizes vigentes da Apple** no momento da submissão:

- Conta Apple Developer ativa, registro do app e identificador de pacote.
- **App com interface nativa e funcionalidades próprias.** Um site apenas empacotado corre risco de recusa.
- Compras de assinatura configuradas, tela de assinatura com preço, período e renovação, e **Restaurar compras**.
- URL da política de privacidade, URL de suporte, rótulos de privacidade e declaração de criptografia (o app usa HTTPS).
- **Exclusão de conta no app** (se houver criação de conta).
- Conta de demonstração e notas para o revisor.
- Textos e capturas de tela em português. Categoria a escolher (Finanças ou Produtividade) conferindo os requisitos de cada uma.
- **TestFlight** para beta interno e externo antes da submissão.
- ❓ **Só iOS no início?** 💡 Sim. O Expo permite Android depois, com a mesma base.

## 9. Marca

Pesquisa no INPI em **https://busca.inpi.gov.br/**. O próprio INPI diz que é imprescindível fazer o maior número de pesquisas possível nas bases antes de pedir o registro. O exame de registrabilidade é feito **separadamente em cada classe**, então um nome pode estar livre numa classe e ocupado em outra.

Classes da Classificação de Nice (o INPI publica a 13ª edição, 2026) para pesquisar:

| Classe | Para que serve neste produto | Prioridade |
|---|---|---|
| **9** | Software e **aplicativos baixáveis** (o app no iPhone) | Principal |
| **42** | Software como serviço e plataforma online, desenvolvimento de software | Principal |
| **36** | Negócios financeiros e monetários (gestão de despesas, acerto de contas) | Alta |
| **35** | Gestão e administração de negócios | Complementar |

Pesquise as variações: **"Meio a Meio"**, "Meio e Meio", "MeioaMeio", "50/50" e nomes parecidos na pronúncia. Além do INPI, procurar o nome na App Store e no Google Play, em domínios (.com.br e .com) e nos perfis de redes sociais. Se o nome estiver livre, um **procurador de propriedade industrial** pode confirmar a análise e fazer o depósito.

Links: [lista de Nice 13 (2026) do INPI](https://www.gov.br/inpi/pt-br/servicos/marcas/classificacao-marcas/ListadeNiceNCL132026.pdf), [etapas do pedido de registro](https://www.gov.br/inpi/pt-br/plataforma-integrada-de-atendimento/arquivos/documentos/etapas-para-pedido-de-registro-de-marca.pdf).

## 10. Roadmap

Cada fase só termina quando o critério de pronto for atendido.

| Fase | O que entra | Pronto quando |
|---|---|---|
| **0. Fundação** | Este documento aprovado. Nome definido. Repositório e projetos Supabase dev/prod. Pacote `core` em TypeScript passando todos os `golden-vectors` (exceto os 2 de arredondamento, que mudam de propósito) | Testes verdes na CI |
| **1. Banco** | Esquema, RLS, funções `create_expense`/`settle`, limite diário no servidor, login | Testes de RLS provam que um usuário não vê grupo de outro. Limite de 2/dia testado |
| **2. App MVP** | Login, grupos, lançar/editar/excluir, 4 formas de divisão, saldo, acerto, várias moedas, parcelas, offline básico | Você e a Franciely usam por 2 semanas via build interno (EAS) |
| **3. Premium** | Tela de assinatura, compras, plano no servidor, restaurar compras | Compra e restauração funcionando no ambiente de testes da Apple |
| **4. Loja** | Busca, resumo, exportação, notificações, acessibilidade, privacidade, exclusão de conta, capturas de tela, TestFlight externo | Aprovado pela revisão da Apple |
| **5. Migração do casal** | Importar os dados do app atual (backup JSON) para o app novo e desligar o PWA | Os dois já usando só o app novo |

## 11. Perguntas em aberto

1. **Grátis × Premium** (seção 3): a tabela está boa? O que sai ou entra em cada plano?
2. **Limite diário** (seção 3): concorda com as 6 regras propostas?
3. **Nome** e domínio, depois da pesquisa de marca.
4. **Só iOS** no começo?
5. **Login:** Apple e e-mail bastam, ou quer Google também?
6. **Convidados sem conta** nos grupos: sim ou não?
7. **Idiomas:** só português do Brasil no início?
8. **Preço:** mensal, anual, vitalício? Com teste grátis?
9. **Quando migrar** o casal do app atual para o novo?

## 12. Riscos

- **Revisão da Apple** (interface nativa, assinatura, exclusão de conta). Mitigação: seguir o checklist da seção 8 desde a fase 2.
- **Marca.** Mitigação: pesquisa e orientação de procurador antes de investir em identidade visual.
- **LGPD.** Mitigação: seção 7.
- **Custos de infraestrutura:** o plano grátis do Supabase pausa projetos parados. Produção precisa de plano pago (confirmar o preço atual) e de um provedor de câmbio.
- **Concorrência** forte (Splitwise e outros). Mitigação: diferenciais da seção 1 validados com usuários reais.
- **Esforço de manutenção** para uma pessoa só: manter o núcleo pequeno e bem testado.
- **Fiscal:** definir com um contador como receber da Apple.
