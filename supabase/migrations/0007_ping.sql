-- Ping diário para o projeto não ser pausado por inatividade (plano grátis do Supabase).
-- Não lê nem grava dado nenhum: só devolve 'ok'. Pode ser chamada sem login.
create function public.ping() returns text language sql stable as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon, authenticated;
