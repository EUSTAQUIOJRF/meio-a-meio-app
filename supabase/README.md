# Banco de dados (Supabase / Postgres)

`migrations/` em ordem:
1. `0001_schema.sql` — tabelas (perfis, grupos, membros, despesas, partes, acertos, plano, contador diário).
2. `0002_rls.sql` — segurança por linha: só membros leem; **nenhuma escrita direta**.
3. `0003_functions.sql` — funções que fazem toda escrita: grupo, convidado, despesa, parcelas, edição com versão, acerto, saldo, uso do dia, exclusão de conta.
4. `0004_invites.sql` — convite por código (16 caracteres, 7 dias) e entrada no grupo, inclusive assumindo o lugar de um convidado.

Regras no servidor: limite de **3 lançamentos por dia** no plano grátis (no fuso do usuário), **parcelas e outra moeda só no premium**, parcelamento conta **1**, edição/exclusão/acerto **não contam**, as partes precisam somar o total e a conversão de moeda é conferida.

## Testar

`tools/run_db_tests.sh` sobe um Postgres temporário, aplica as migrations e roda `tests/`. Nada toca em projeto Supabase real.
Os testes usam um arquivo de apoio (`tests/00_shim.sql`) que imita o schema `auth` do Supabase. **Ainda não foram rodados num projeto Supabase de verdade**: fazer isso no projeto de desenvolvimento antes de confiar.

## Erros que o app deve traduzir

`NOT_AUTHENTICATED`, `NOT_MEMBER`, `DAILY_LIMIT`, `PREMIUM_REQUIRED:installments|multicurrency`, `INVALID:<motivo>`, `CONFLICT`, `NOT_FOUND`.
