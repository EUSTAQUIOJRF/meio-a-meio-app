# Regras do app atual (PWA do casal)

Especificação do comportamento do app que vocês usam hoje, escrita a partir do código real
(`EUSTAQUIOJRF/meio-a-meio`, commit `9fef3a5`). Serve de referência para o app novo: o que for
mantido deve bater com `spec/golden-vectors.json`; o que for mudado de propósito está marcado como
**MUDA**.

## 1. Convenções

- Existem duas pessoas fixas: **A** e **B**.
- **Saldo > 0 significa que B deve a A.** Saldo < 0, que A deve a B. A tela troca o texto conforme quem está olhando.
- O saldo é mostrado na **moeda principal** do grupo.

## 2. Lançamento

Campos de uma despesa: descrição, valor (2 casas), moeda, **cotação** (quanto vale 1 unidade da moeda da
despesa na moeda principal, gravada no momento do lançamento), data, quem pagou (A ou B), divisão,
segmento, observação, marcação de excluído (a linha não some, fica marcada), `createdAt`, `updatedAt` e,
se for parcela, `series {id, i, n}`.

### Formas de divisão (`shares`)

| Modo | Quanto cada um deve consumir |
|---|---|
| `equal` | valor / 2 para cada um |
| `percent` | valor × % de cada um. As porcentagens precisam somar 100 (tolerância 0,01) |
| `exact` | valores digitados. Precisam somar o valor da despesa (tolerância 0,011) |
| `full` | quem **não** pagou deve o valor inteiro |

### Efeito no saldo (`effect`), na moeda principal

- Despesa paga por **A**: `+ parte de B × cotação`.
- Despesa paga por **B**: `− parte de A × cotação`.
- Acerto pago por **A**: `+ valor × cotação`. Acerto pago por **B**: `− valor × cotação`.

### Saldo (`balance`)

`balance = arredondar2( soma do efeito de todos os lançamentos que estão ativos e já venceram )`

- **Excluídos** não entram.
- **Futuros** (data posterior a hoje, pela data do aparelho) não entram: aparecem como "agendada" e passam a contar quando a data chega.
- O arredondamento a 2 casas acontece **só no final**, sobre a soma.

## 3. Moedas

- A cotação sugerida vem de um serviço gratuito de câmbio (com um segundo serviço de reserva) e fica em cache por 6 horas. Pode ser digitada à mão.
- Trocar a **moeda principal** reconverte as despesas em outras moedas pela cotação do dia (e guarda a base usada).
- O cartão de saldo mostra o valor **grande na moeda do dia a dia** (a da despesa mais recente que não é a principal) e o valor pequeno na moeda principal. Para isso, despesas nessa moeda valem pelo valor original, e as demais são convertidas por uma única cotação (a da despesa mais recente). É uma aproximação de exibição, não de contabilidade.

## 4. Acerto

- Quem paga é quem deve: saldo > 0 sugere que B paga A, e o contrário também.
- Valor sugerido: o saldo inteiro, na moeda escolhida (padrão: a moeda do dia a dia, senão a principal).
- Na moeda do dia a dia, a cotação sugerida é a **média das despesas em aberto** (`|saldo| / |saldo na moeda do dia a dia|`), para o saldo zerar nas duas moedas. Botão "Hoje" usa a cotação atual.
- Pode ser parcial. Os acertos aparecem na lista e entram no saldo como qualquer lançamento.

## 5. Parcelas

- Repetição mensal de 2 a 60 vezes. Cria **uma linha independente por mês**, todas com os mesmos dados e `series {id, i, n}`.
- Data de cada parcela = data da primeira + `i` meses, **sem passar do último dia do mês** (31/01 → 28/02 → 31/03; 29/02/2024 + 12 meses = 28/02/2025). Ver `add_months` em `golden-vectors.json`.
- Editar uma parcela pode ser **só nela ou nela e nas seguintes**. Descrição, valor, moeda, cotação, segmento, quem pagou, divisão e observação se propagam. A data não.
- Excluir também pode ser só aquela ou ela e as seguintes.
- Parcelas futuras ficam fora do saldo e do resumo "todo o período". O resumo de um mês específico inclui as agendadas daquele mês.

## 6. Busca, listas e resumo (comportamento de produto a preservar)

- **Busca**: ignora maiúsculas e acentos. Todos os termos digitados precisam aparecer em algum destes campos: descrição, observação, nome do segmento, moeda, valor (em `10,50` e `10.50`), quem pagou, "acerto", "parcela", "agendada". O trecho encontrado é destacado.
- **Lista**: agrupada por mês (mais recente primeiro) ou por segmento (maior total primeiro). Filtros por segmento e por mês. Totais na moeda principal. Acertos não entram no "total gasto".
- **Resumo**: total gasto, quanto cada um pagou e a parte de cada um, total por segmento com %, últimos 6 meses.
- **Exportação**: CSV (separador `;`, UTF-8 com BOM, vírgula decimal) e backup em JSON.

## 7. Sincronização atual

- Banco de chave-valor no Supabase. Cada linha tem `updated_ms`. **Vale a edição mais recente por linha** (a última escrita ganha). Exclusão é só uma marcação, para a exclusão também sincronizar.
- Funciona offline: o aparelho guarda o que mudou e envia quando houver internet.
- O "grupo" é um código secreto digitado nos dois aparelhos. Não existe conta de usuário.

## 8. Fraquezas conhecidas (o app novo deve resolver)

| # | Fraqueza no app atual | No app novo |
|---|---|---|
| 1 | Só duas pessoas, fixas (A e B) | **MUDA**: N pessoas por grupo, vários grupos |
| 2 | Sem login. Quem tem o código lê e escreve tudo | **MUDA**: conta de usuário + regras de acesso por usuário no banco |
| 3 | Valores em ponto flutuante e divisão em "meio centavo": uma despesa de 100,01 dividida ao meio deixa cada um com 50,005, e o saldo arredonda para 50,01 | **MUDA**: valores em **centavos inteiros** e regra fixa para o centavo que sobra (ver `docs/PRODUTO.md`, seção 5) |
| 4 | Arredondar só no final acumula erro: três despesas de 10,01 dão saldo 15,02, que não corresponde a nenhuma divisão em centavos | **MUDA**: arredondar por despesa, em centavos |
| 5 | A última escrita ganha: duas pessoas editando a mesma linha ao mesmo tempo perdem uma edição | A decidir (versão por linha e aviso de conflito) |
| 6 | O saldo "na moeda do dia a dia" usa uma cotação única, só para exibição | Mostrar cada moeda com o saldo próprio, ou só a moeda principal |
| 7 | "Hoje" vem do relógio do aparelho | Dia do usuário definido pelo fuso do perfil, e validado no servidor para o limite diário |
| 8 | Cotações vêm de serviços gratuitos sem garantia | Verificar termos de uso comercial e escolher provedor para produção |

Os cenários 3 e 4 estão em `golden-vectors.json` como `arredondamento_um_centavo` (saldo 50,01) e
`arredondamento_acumulado` (saldo 15,02) e são marcados como **apenas observados**: documentam o que o app
atual faz, e **não** são o resultado esperado do app novo.

## 9. Como usar os casos de teste

`spec/golden-vectors.json` traz 19 cenários com os lançamentos de entrada e, para cada um, `shares`,
`effect` e `balance` calculados pelo app atual. Em 17 deles o saldo também foi conferido por uma conta
feita à mão (`expected_balance_by_hand`); o gerador falha se o app atual e a conta à mão divergirem.

Para regerar: `python3 tools/generate_golden_vectors.py <index.html do app atual> <commit>`.
