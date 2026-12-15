-- Funções de apoio dos testes (só existem no banco de teste).
create schema t;
grant usage on schema t to authenticated, anon;
create function t.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, false);
  execute 'set role authenticated';
end $$;
create function t.logout() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', '', false);
end $$;
create function t.eq(p_name text, p_got anyelement, p_want anyelement) returns void language plpgsql as $$
begin
  if p_got is distinct from p_want then
    raise exception 'FALHOU [%]: obtido %, esperado %', p_name, p_got, p_want;
  end if;
  raise notice 'ok  %', p_name;
end $$;
-- Espera que o comando falhe com esta mensagem.
create function t.fails(p_name text, p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm like p_msg || '%' then raise notice 'ok  % (%)', p_name, sqlerrm; return; end if;
    raise exception 'FALHOU [%]: erro inesperado: %', p_name, sqlerrm;
  end;
  raise exception 'FALHOU [%]: deveria ter dado erro %', p_name, p_msg;
end $$;
grant execute on all functions in schema t to authenticated, anon;
-- usuários de teste
insert into auth.users(id, email) values
 ('00000000-0000-0000-0000-00000000000a','ana@x'),
 ('00000000-0000-0000-0000-00000000000b','bia@x'),
 ('00000000-0000-0000-0000-00000000000c','caio@x'),
 ('00000000-0000-0000-0000-00000000000d','duda@x');
