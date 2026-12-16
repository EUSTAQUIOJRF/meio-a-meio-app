# 0a0 — app (produto)

Versão de produto do 0a0 ("zero a zero"): divisão de despesas em grupos, para iPhone, com plano grátis (3 lançamentos por dia) e premium.

> O app que o casal usa hoje é o PWA do repositório [`meio-a-meio`](https://github.com/EUSTAQUIOJRF/meio-a-meio). Este repositório é o produto novo, construído do zero com Expo / React Native e Supabase.

## Status

**Fase 0 (fundação), em andamento.** Núcleo financeiro e banco (fase 1) escritos e testados. Ainda não há app. O que existe:

| Pasta | Conteúdo |
|---|---|
| `docs/PRODUTO.md` | Desenho do produto: planos, regras do limite diário, modelo de dados, arquitetura, loja, marca, roadmap e perguntas em aberto |
| `spec/regras-do-app-atual.md` | Regras do app atual escritas a partir do código, e o que muda no app novo |
| `spec/golden-vectors.json` | 19 cenários com os números que o app atual calcula, para testar o núcleo financeiro novo |
| `packages/core/` | Núcleo financeiro em TypeScript: dinheiro em centavos, divisão com regra do centavo que sobra, saldo por membro, menos transferências e parcelas. Roda `npm test` |
| `supabase/` | Banco: tabelas, segurança por linha, funções de escrita, limite diário e convites, com testes (`tools/run_db_tests.sh`) |
| `tools/generate_golden_vectors.py` | Gera o arquivo acima rodando o app atual num navegador |

Comece por `docs/PRODUTO.md` (as perguntas em aberto estão na seção 11). Opções de logo em `design/logos-divide/` (atual) e `design/logos/` (primeiras ideias).

## Segredos

Nunca versionar chaves. A chave `secret` / `service_role` do Supabase não pode estar neste repositório nem dentro do app. Variáveis de ambiente vão em `.env` (ignorado pelo git).
