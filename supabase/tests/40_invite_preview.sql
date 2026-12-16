-- ===== Prévia do convite =====
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare g uuid; gui uuid; code text;
begin
  g := create_group('Prévia', 'BRL', 'Ana');
  gui := add_guest_member(g, 'Franciely');
  code := create_invite(g);
  perform set_config('t.pg', g::text, false);
  perform set_config('t.pgui', gui::text, false);
  perform set_config('t.pcode', code, false);
end $body$;

select t.login('00000000-0000-0000-0000-00000000000d');
do $body$
declare r jsonb;
begin
  r := invite_preview(current_setting('t.pcode'));
  perform t.eq('prévia: nome do grupo', r->>'group_name', 'Prévia');
  perform t.eq('prévia: lista o convidado sem conta', jsonb_array_length(r->'guests'), 1);
  perform t.eq('prévia: nome do convidado', r->'guests'->0->>'display_name', 'Franciely');
  perform t.eq('prévia: id do convidado', r->'guests'->0->>'id', current_setting('t.pgui'));
  perform t.fails('código inválido', $f$select invite_preview('0000000000000000')$f$, 'INVALID:invite');
  -- a prévia não dá acesso ao grupo
  perform t.eq('prévia não vira membro', (select count(*) from groups)::int, 0);
  perform join_group(current_setting('t.pcode'), 'Duda', current_setting('t.pgui')::uuid);
  perform t.eq('depois de assumir, grupo visível', (select count(*) from groups where name='Prévia')::int, 1);
  perform t.eq('depois de assumir, sem convidados livres', jsonb_array_length(invite_preview(current_setting('t.pcode'))->'guests'), 0);
end $body$;

select t.logout();
do $body$ begin
  perform t.fails('anon não vê prévia', $f$set role anon; select invite_preview('x')$f$, 'permission denied');
end $body$;
reset role;

-- ===== Ping =====
select t.logout();
set role anon;
do $body$ begin perform t.eq('ping responde sem login', public.ping(), 'ok'); end $body$;
reset role;
