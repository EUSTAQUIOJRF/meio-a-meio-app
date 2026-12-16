-- Limite do plano grátis: 3 lançamentos por dia (antes 2). Decisão de 16/12/2026.
-- Só troca o valor; as permissões da função e a regra de contagem continuam as mesmas.
create or replace function public.free_daily_limit() returns int language sql immutable as $$ select 3 $$;
