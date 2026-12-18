\set ON_ERROR_STOP on
select t.logout();
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare g uuid; code text;
begin
  perform set_pix_key('  ana@pix.com ');
  perform t.eq('minha chave (trim)', my_pix(), 'ana@pix.com');
  perform t.fails('chave longa demais', format($f$select set_pix_key(%L)$f$, repeat('x', 78)), 'INVALID:pix');
  g := create_group('Pix', 'BRL', 'Ana');
  perform set_config('t.g80', g::text, false);
  perform set_config('t.code80', create_invite(g), false);
end $body$;
select t.login('00000000-0000-0000-0000-00000000000b');
do $body$ begin perform join_group(current_setting('t.code80'), 'Bia'); end $body$;
do $body$
declare g uuid := current_setting('t.g80')::uuid;
begin
  perform t.eq('Bia vê a chave da Ana', (select pix_key from group_pix(g) limit 1), 'ana@pix.com');
  perform t.eq('só quem tem chave aparece', (select count(*) from group_pix(g))::int, 1);
end $body$;
select t.login('00000000-0000-0000-0000-00000000000c');
do $body$ begin
  perform t.fails('estranho não vê', format($f$select * from group_pix(%L)$f$, current_setting('t.g80')), 'NOT_MEMBER');
end $body$;
select t.login('00000000-0000-0000-0000-00000000000a');
select set_pix_key('');
do $body$ begin perform t.eq('limpou', my_pix(), null); end $body$;

-- ===== chave de convidado (0014) =====
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare g uuid := current_setting('t.g80')::uuid; gid uuid; ana uuid; bia uuid;
begin
  perform add_guest_member(g, 'Gui');
  select id into gid from group_members where group_id = g and user_id is null;
  perform set_config('t.gid80', gid::text, false);
  perform set_guest_pix(gid, '  gui@pix.com ');
  perform t.eq('chave do convidado vista no grupo', (select pix_key from group_pix(g) where member_id = gid), 'gui@pix.com');
  select id into ana from group_members where group_id = g and user_id = '00000000-0000-0000-0000-00000000000a';
  perform t.fails('não define chave de quem tem conta', format($f$select set_guest_pix(%L, 'x@y.com')$f$, ana), 'FORBIDDEN');
  perform t.fails('chave longa', format($f$select set_guest_pix(%L, %L)$f$, gid, repeat('x', 78)), 'INVALID:pix');
end $body$;
-- outro membro também pode corrigir
select t.login('00000000-0000-0000-0000-00000000000b');
do $body$ begin
  perform set_guest_pix(current_setting('t.gid80')::uuid, 'novo@pix.com');
  perform t.eq('outro membro corrigiu', (select pix_key from group_pix(current_setting('t.g80')::uuid) where member_id = current_setting('t.gid80')::uuid), 'novo@pix.com');
end $body$;
-- quem não é do grupo não mexe
select t.login('00000000-0000-0000-0000-00000000000c');
do $body$ begin
  perform t.fails('estranho não mexe', format($f$select set_guest_pix(%L, 'z@z.com')$f$, current_setting('t.gid80')), 'NOT_MEMBER');
end $body$;
