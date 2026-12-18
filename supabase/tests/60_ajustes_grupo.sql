\set ON_ERROR_STOP on
-- ===== Ajustes do grupo (0011) =====
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare g uuid; ana uuid; code text;
begin
  g := create_group('Ajustes', 'BRL', 'Ana');
  perform set_config('t.g60', g::text, false);
  perform rename_group(g, '  Casa Nova ');
  perform t.eq('renomeou (com trim)', (select name from groups where id = g), 'Casa Nova');
  perform t.fails('nome vazio', format($f$select rename_group(%L, '  ')$f$, g), 'INVALID:name');
  perform set_group_currency(g, 'usd');
  perform t.eq('moeda trocada em grupo vazio', (select base_currency from groups where id = g), 'USD');
  perform t.fails('moeda inválida', format($f$select set_group_currency(%L, 'US')$f$, g), 'INVALID:currency');
  select id into ana from group_members where group_id = g and user_id = '00000000-0000-0000-0000-00000000000a';
  perform create_expense(g, ana, 'Teste', 'USD', 1, null, '', jsonb_build_array(jsonb_build_object(
    'amount_minor',1000,'amount_base_minor',1000,'spent_on',current_date,
    'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',1000)))));
  perform t.fails('moeda trava com despesa', format($f$select set_group_currency(%L, 'EUR')$f$, g), 'INVALID:has_data');
  code := create_invite(g);
  perform set_config('t.code60', code, false);
end $body$;

-- Bia entra como membro comum: não pode mexer nos ajustes
select t.login('00000000-0000-0000-0000-00000000000b');
do $body$
declare g uuid := current_setting('t.g60')::uuid; code text := current_setting('t.code60');
begin
  perform join_group(code, 'Bia');
  perform t.fails('membro comum não renomeia', format($f$select rename_group(%L, 'X')$f$, g), 'FORBIDDEN');
  perform t.fails('membro comum não troca moeda', format($f$select set_group_currency(%L, 'EUR')$f$, g), 'FORBIDDEN');
  perform t.fails('membro comum não exclui', format($f$select delete_group(%L)$f$, g), 'FORBIDDEN');
end $body$;

-- Caio (de fora) também não
select t.login('00000000-0000-0000-0000-00000000000c');
do $body$
declare g uuid := current_setting('t.g60')::uuid;
begin
  perform t.fails('estranho não renomeia', format($f$select rename_group(%L, 'X')$f$, g), 'NOT_MEMBER');
  perform t.fails('estranho não exclui', format($f$select delete_group(%L)$f$, g), 'NOT_MEMBER');
  perform t.fails('função interna fechada', $$select _require_owner(gen_random_uuid())$$, 'permission denied');
end $body$;

-- Ana exclui: tudo some junto
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare g uuid := current_setting('t.g60')::uuid;
begin
  perform delete_group(g);
  perform t.eq('grupo excluído', (select count(*) from groups where id = g)::int, 0);
  perform t.eq('despesas foram junto', (select count(*) from expenses where group_id = g)::int, 0);
  perform t.eq('membros foram junto', (select count(*) from group_members where group_id = g)::int, 0);
end $body$;
