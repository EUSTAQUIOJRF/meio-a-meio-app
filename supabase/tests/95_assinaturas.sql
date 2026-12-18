\set ON_ERROR_STOP on
select t.logout();
insert into auth.users(id, email) values ('00000000-0000-0000-0000-0000000000b1','s1@x');
do $body$
declare u uuid := '00000000-0000-0000-0000-0000000000b1'; r text;
begin
  perform t.eq('começa grátis', (select plan from entitlements where user_id = u), 'free');
  r := apply_rc_event(u, true, now() + interval '30 days', 1000, 'revenuecat:app_store');
  perform t.eq('compra aplicada', r, 'ok');
  perform t.eq('virou premium', is_premium(u), true);
  r := apply_rc_event(u, false, now(), 500, 'revenuecat:app_store');
  perform t.eq('aviso antigo ignorado', r, 'stale');
  perform t.eq('continua premium', is_premium(u), true);
  r := apply_rc_event(u, true, now() + interval '30 days', 1000, 'revenuecat:app_store');
  perform t.eq('reentrega do mesmo aviso é idempotente', r, 'ok');
  r := apply_rc_event(u, false, now() - interval '1 second', 2000, 'revenuecat:app_store');
  perform t.eq('expiração aplicada', r, 'ok');
  perform t.eq('voltou ao grátis', is_premium(u), false);
  perform t.eq('usuário inexistente', apply_rc_event('00000000-0000-0000-0000-00000000ffff', true, null, 1, 'x'), 'unknown_user');
end $body$;
-- o app (usuário logado) não pode chamar nem escrever
select t.login('00000000-0000-0000-0000-0000000000b1');
select t.fails('app não chama apply_rc_event', $q$select apply_rc_event('00000000-0000-0000-0000-0000000000b1', true, null, 9, 'x')$q$, 'permission denied');
select t.fails('app não grava em entitlements', $q$update entitlements set plan='premium'$q$, 'permission denied');
select t.logout();
