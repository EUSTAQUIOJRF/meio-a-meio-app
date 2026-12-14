# Meio a Meio — desenho do produto

**Status:** rascunho 2. Atualizado em 14/12/2026 com as suas respostas à seção 11.
**Legenda:** ✅ **Decidido** = veio de você. 💡 **Proposta** = suposição minha, para você aceitar, mudar ou recusar. ❓ **Em aberto** = precisa da sua decisão (lista na seção 11).

## 0. O que já foi decidido

- ✅ O app novo é **gratuito para baixar**, com **até 2 lançamentos por dia** no plano grátis.
- ✅ O **plano premium** libera todos os recursos que o app atual já tem e alguns novos, no estilo do Splitwise.
- ✅ O casal continua usando o **app atual (PWA)** enquanto o produto novo é construído. O PWA fica no repositório `meio-a-meio` e só recebe correções.
- ✅ Build na nuvem com **Expo / EAS**. Desenvolvimento no Windows durante a semana e no Mac aos fins de semana. A conta Apple Developer já existe.
- ✅ **Grátis × premium** (seção 3) e **regras do limite diário**: aprovados como propostos.
- ✅ **Plataformas:** iPhone **e Android** desde o início.
- ✅ **Login:** só por **e-mail** (sem login social).
- ✅ **Convidados sem conta** nos grupos: sim.
- ✅ **Idiomas:** português do Brasil e inglês.
- ✅ **Cobrança:** planos **mensal e anual**.
- ✅ **Migração** do casal: só depois de uns 2 semanas de uso do app novo em teste.
- ✅ **Nome:** "Meio a Meio" por ora. Alternativas e logomarcas na seção 9.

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

✅ Planos **mensal** e **anual**. 💡 Valores abaixo são proposta, a confirmar nas lojas.

### Preços dos concorrentes (pesquisa de dez/2026)

Os preços variam por país, loja e promoção, e os blogs divergem entre si. Use como ordem de grandeza.

| App | Plano pago | Grátis |
|---|---|---|
| **Splitwise Pro** | US$ 4,99/mês ou US$ 39,99/ano nos EUA (alguns relatam US$ 49,99 ou 59,99/ano na tela de assinatura). Na Europa, € 5,99/mês ou € 47,99/ano. Cobrado **por pessoa** | 3 a 4 lançamentos por dia, com anúncios |
| **Settle Up Premium** | US$ 3,99/mês ou US$ 19,99/ano | Sem limite diário publicado, com anúncios |
| **Splital Pro** | € 19,99/ano | Limitado |
| **Splid Plus** | US$ 3,99 **uma vez só** | Grupos limitados, sem anúncios |
| **Tricount** | Nenhum | Totalmente grátis |

Fontes: [Splitwise (Hippo Split)](https://hipposplit.com/blog/splitwise-review/), [EconoGlance](https://www.econoglance.com/blog/splitwise-pro-price-2026), [GoodShare](https://goodshare.app/blog/splitwise-alternatives/), [Splital](https://splital.com/blog/splitwise-pro-vs-free).

Leituras úteis:
- A faixa de mercado é **US$ 20 a 60 por ano**. Splitwise fica no topo e Settle Up na base.
- O limite do **nosso grátis (2/dia) é mais apertado** que o do Splitwise (3 a 4/dia). Isso pode afastar quem está só testando. Vale reavaliar para 3 depois de ver o uso real.
- Há concorrente 100% grátis (Tricount). O premium precisa se justificar por **parcelas, multimoeda e resumos**, que são o nosso diferencial.
- O Splitwise cobra por pessoa. ❓ No nosso caso, uma assinatura cobre só quem assina, ou o **grupo todo**? Cobrir o grupo seria um argumento de venda, mas custa receita e é mais complexo.

### Splitwise Pro no Brasil (App Store, telas enviadas em 14/12/2026)

| Item | Valor |
|---|---|
| Mensal | R$ 9,90 (vários pacotes iguais), e um de R$ 19,90 |
| Anual | R$ 99,90, e um de R$ 149,90 |

O que o Splitwise Pro oferece, segundo a descrição deles na loja: (1) recibos em alta resolução na nuvem, com 10 GB; (2) leitura de recibos por OCR e divisão por item; (3) backup em JSON baixável pelo site; (4) conversão de moedas com o Open Exchange Rates; (5) ferramenta de gastos por categoria; (6) busca em todo o histórico.

✅ **Objetivo definido por você:** oferecer o **mesmo que o Splitwise, mais barato**.

### 💡 Proposta de preço (a validar)

| Plano | Splitwise Brasil | Proposta | Diferença |
|---|---|---|---|
| Mensal | R$ 9,90 | **R$ 6,90** | cerca de 30% menor |
| Anual | R$ 99,90 | **R$ 49,90** | cerca de 50% menor. Equivale a R$ 4,16 por mês |
| Teste grátis | | 7 dias no anual | opcional |

Pontos de atenção:
- **"O mesmo" inclui itens caros de manter:** leitura de recibo por OCR (custo por foto, ou um serviço de IA) e armazenamento de fotos na nuvem. Esses dois são os que mais pesam no custo. Sugiro entrarem numa fase posterior ao MVP, com cota (por exemplo 2 GB por usuário em vez de 10 GB) para o custo não passar da receita.
- **Cotações:** o Splitwise usa o Open Exchange Rates, que é pago para uso comercial. Precisamos de um provedor de câmbio com plano pago e conferir os termos.
- **Quem for cobrado:** ainda em aberto (cada um ou o grupo, seção 11).
- Descontando a comissão das lojas (seção abaixo), R$ 49,90 por ano rende cerca de R$ 42 líquidos na Apple antes de impostos, ou cerca de R$ 45 se usar pagamento alternativo.

### Comissão das lojas

**Apple, no Brasil** (mudou em junho de 2026, **confirmar no App Store Connect antes de precificar**):

- Desde 18/06/2026, apps na App Store no Brasil podem oferecer **métodos de pagamento alternativos** e **links para um site** para concluir a compra. A Apple não faz reembolso nesses casos.
- A comissão foi reduzida para **10% para a grande maioria dos desenvolvedores**, incluindo os do Programa de Pequenas Empresas.
- Usando o sistema de compras da Apple, há ainda uma **taxa de processamento de 5%**, segundo a imprensa.

Fontes: [Apple Brasil](https://www.apple.com/br/newsroom/2026/06/apple-announces-changes-to-ios-in-brazil/), [Jornal de Brasília](https://jornaldebrasilia.com.br/noticias/economia/apple-libera-sistema-de-pagamentos-em-aplicativos-no-brasil-apos-acordo-com-o-cade/), [TecMundo](https://www.tecmundo.com.br/mercado/413975-apple-oficializa-lojas-externas-no-brasil-e-outros-meios-de-pagamento-na-app-store.htm).

**Google Play:** a comissão e as regras de pagamento alternativo devem ser **conferidas no Play Console**. Não pesquisei neste rascunho.

💡 Começar com o **sistema de compras de cada loja** (mais simples, com restauração e reembolso tratados por ela) e reavaliar o pagamento alternativo quando houver receita.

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
- ✅ **Convidados sem conta** (membro que existe só pelo nome): sim. Mais tarde a pessoa pode criar conta e assumir o nome dela no grupo.

## 6. Arquitetura

💡 Escolhas iniciais, revisáveis:

- **App:** Expo (React Native) + TypeScript, com navegação por arquivos (Expo Router). Interface **nativa**, não uma página web empacotada.
- **Regras financeiras:** um pacote TypeScript puro (`packages/core`), sem tela, testado com `spec/golden-vectors.json`. É a parte mais cara de errar, então fica isolada.
- **Banco e login:** Supabase (Postgres, Auth, RLS, Edge Functions). Login só por **e-mail** (código por e-mail ou senha). Sem login social, o que evita a regra da Apple de oferecer "Entrar com a Apple". Se um dia entrar Google ou Apple, rever isso.
- **Offline:** banco local no aparelho (SQLite) com fila de envio. 💡 Primeiro uma versão simples (a última edição vale por linha, como hoje, mas com número de versão para detectar conflito).
- **Assinaturas:** compras dentro do app pela **Apple e pelo Google Play**, validadas por um serviço intermediário (por exemplo RevenueCat, que cobre as duas lojas) ou direto no servidor. Um webhook grava em `entitlements`.
- **Câmbio:** hoje o app usa serviços gratuitos. Para produção, conferir os termos de uso comerciais e escolher um provedor com garantia.
- **Notificações:** `expo-notifications` (push da Apple e do Google).
- **Idiomas:** português do Brasil e inglês desde o início, com textos separados do código (i18n). Moeda e data seguem a região do aparelho.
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

## 8. Checklist das lojas (App Store e Google Play)

Conferir contra as **diretrizes vigentes da Apple** no momento da submissão:

- Conta Apple Developer ativa, registro do app e identificador de pacote.
- **App com interface nativa e funcionalidades próprias.** Um site apenas empacotado corre risco de recusa.
- Compras de assinatura configuradas, tela de assinatura com preço, período e renovação, e **Restaurar compras**.
- URL da política de privacidade, URL de suporte, rótulos de privacidade e declaração de criptografia (o app usa HTTPS).
- **Exclusão de conta no app** (se houver criação de conta).
- Conta de demonstração e notas para o revisor.
- Textos e capturas de tela em português. Categoria a escolher (Finanças ou Produtividade) conferindo os requisitos de cada uma.
- **TestFlight** para beta interno e externo antes da submissão.
- ✅ **iOS e Android.** A mesma base Expo serve as duas. Isso soma o checklist do Google Play: conta de desenvolvedor (taxa única), formulário de segurança de dados, e **testes fechados obrigatórios para contas pessoais novas** (confirmar a regra vigente no Play Console).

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

### Nome: "Meio a Meio" e 3 alternativas

✅ Por ora fica **Meio a Meio**. Pesquisa no INPI (14/12/2026), classes 9, 35, 36 e 42: nenhum registro vigente, só extintos ou arquivados de empresas de outros ramos (confecções, alimentos). Falta checar nomes parecidos, lojas, domínios e redes.

Alternativas sugeridas, **nenhuma pesquisada ainda**:

| Nome | Ideia | Pontos fortes | Cuidados |
|---|---|---|---|
| **Quites** | "Estamos quites": dívida zerada | Curto, simpático, vira o objetivo do app. Funciona em inglês como nome inventado | Pode ser visto como descritivo. Podem existir outros apps com "quite" no nome |
| **Racha** | "Racha a conta", expressão brasileira | Memorável e muito brasileiro | Nome comum, tende a ser registro fraco e a ter muita concorrência. Pouco claro para quem fala inglês |
| **Acerta** | "Acerta as contas" | Remete ao botão central do app | Palavra comum. Provável conflito com marcas de outros setores |

Os 4 nomes têm logomarca-conceito em `design/logos/` (SVG, 512×512, formato de ícone de app). Prévia: `design/logos/opcoes-de-logo.png`. São rascunhos de direção, sem tipografia nem versão final.

Links: [lista de Nice 13 (2026) do INPI](https://www.gov.br/inpi/pt-br/servicos/marcas/classificacao-marcas/ListadeNiceNCL132026.pdf), [etapas do pedido de registro](https://www.gov.br/inpi/pt-br/plataforma-integrada-de-atendimento/arquivos/documentos/etapas-para-pedido-de-registro-de-marca.pdf).

## 10. Roadmap

Cada fase só termina quando o critério de pronto for atendido. O app nasce para iPhone e Android.

| Fase | O que entra | Pronto quando |
|---|---|---|
| **0. Fundação** | Este documento aprovado. Nome definido. Repositório e projetos Supabase dev/prod. Pacote `core` em TypeScript passando todos os `golden-vectors` (exceto os 2 de arredondamento, que mudam de propósito) | Testes verdes na CI |
| **1. Banco** | Esquema, RLS, funções `create_expense`/`settle`, limite diário no servidor, login | Testes de RLS provam que um usuário não vê grupo de outro. Limite de 2/dia testado |
| **2. App MVP** | Login, grupos, lançar/editar/excluir, 4 formas de divisão, saldo, acerto, várias moedas, parcelas, offline básico | Você e a Franciely usam por 2 semanas via build interno (EAS) |
| **3. Premium** | Tela de assinatura, compras, plano no servidor, restaurar compras | Compra e restauração funcionando no ambiente de testes da Apple e do Google |
| **4. Loja** | Busca, resumo, exportação, notificações, acessibilidade, privacidade, exclusão de conta, capturas de tela, TestFlight externo | Aprovado pela revisão da Apple |
| **5. Migração do casal** | Importar os dados do app atual (backup JSON) para o app novo e desligar o PWA | Os dois já usando só o app novo |

## 11. Perguntas em aberto

Respondidas em 14/12/2026: grátis × premium, limite diário, plataformas, login, convidados, idiomas, planos mensal e anual, migração. O nome está provisório (seção 9). Ficam:

1. **Valores:** confirmar R$ 6,90/mês e R$ 49,90/ano (seção 4).
2. **Assinatura do grupo:** cada pessoa assina por si, ou uma assinatura cobre o grupo todo?
3. **Limite do grátis:** manter 2 por dia (decidido) ou testar 3 depois, como o Splitwise?
4. **Nome final e logomarca:** escolher entre as 4 opções depois da pesquisa de marca.
5. **Acesso por e-mail:** código enviado por e-mail (sem senha) ou e-mail e senha?
6. **Taxas e regras do Google Play:** conferir comissão, pagamento alternativo e o teste fechado exigido de contas novas.

## 12. Riscos

- **Revisão da Apple** (interface nativa, assinatura, exclusão de conta). Mitigação: seguir o checklist da seção 8 desde a fase 2.
- **Marca.** Mitigação: pesquisa e orientação de procurador antes de investir em identidade visual.
- **LGPD.** Mitigação: seção 7.
- **Custos de infraestrutura:** o plano grátis do Supabase pausa projetos parados. Produção precisa de plano pago (confirmar o preço atual) e de um provedor de câmbio.
- **Concorrência** forte (Splitwise e outros). Mitigação: diferenciais da seção 1 validados com usuários reais.
- **Esforço de manutenção** para uma pessoa só: manter o núcleo pequeno e bem testado.
- **Fiscal:** definir com um contador como receber da Apple.
