\set ON_ERROR_STOP on
-- Ana vira premium (como o webhook faria, com permissão de servidor).
update entitlements set plan='premium', source='teste' where user_id='00000000-0000-0000-0000-00000000000a';

select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare
  g uuid := (select id from t.ids where name='g1');
  ana uuid := (select id from group_members where group_id=g and display_name='Ana');
  bia uuid := (select id from group_members where group_id=g and display_name='Bia');
  ghost uuid := (select id from t.ids where name='ghost');
  sh jsonb; res jsonb; i int; id1 uuid;
begin
  perform t.eq('premium: sem limite informado', (my_usage()->>'daily_limit') is null, true);

  -- validações do servidor
  sh := jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',5000),
                          jsonb_build_object('member_id',bia,'share_base_minor',4999));
  perform t.fails('partes que não somam o total',
    format($f$select create_expense(%L,%L,'x','BRL',1,null,'',%L::jsonb)$f$, g, ana,
      jsonb_build_array(jsonb_build_object('amount_minor',10000,'amount_base_minor',10000,'spent_on',current_date,'shares',sh))::text),
    'INVALID:shares_sum');
  perform t.fails('conversão errada',
    format($f$select create_expense(%L,%L,'x','USD',5,null,'',%L::jsonb)$f$, g, ana,
      jsonb_build_array(jsonb_build_object('amount_minor',1000,'amount_base_minor',4999,'spent_on',current_date,
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',4999))))::text),
    'INVALID:amount_base');
  perform t.fails('membro de outro grupo nas partes',
    format($f$select create_expense(%L,%L,'x','BRL',1,null,'',%L::jsonb)$f$, g, ana,
      jsonb_build_array(jsonb_build_object('amount_minor',100,'amount_base_minor',100,'spent_on',current_date,
        'shares', jsonb_build_array(jsonb_build_object('member_id','00000000-0000-0000-0000-000000000001','share_base_minor',100))))::text),
    'INVALID:shares_member');
  perform t.fails('data absurda',
    format($f$select create_expense(%L,%L,'x','BRL',1,null,'',%L::jsonb)$f$, g, ana,
      jsonb_build_array(jsonb_build_object('amount_minor',100,'amount_base_minor',100,'spent_on','1900-01-01',
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',100))))::text),
    'INVALID:date');

  -- parcelamento premium: 3x de 100,00 em datas distintas, passadas, conta como 1 lançamento
  perform t.eq('uso antes das parcelas', (my_usage()->>'used_today')::int, 3);
  res := create_expense(g, ana, 'TV', 'BRL', 1, null, '', jsonb_build_array(
     jsonb_build_object('amount_minor',10000,'amount_base_minor',10000,'spent_on','2020-01-31',
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',5000),jsonb_build_object('member_id',bia,'share_base_minor',5000))),
     jsonb_build_object('amount_minor',10000,'amount_base_minor',10000,'spent_on','2020-02-29',
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',5000),jsonb_build_object('member_id',bia,'share_base_minor',5000))),
     jsonb_build_object('amount_minor',10000,'amount_base_minor',10000,'spent_on',(current_date+90)::text,
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',5000),jsonb_build_object('member_id',bia,'share_base_minor',5000)))));
  perform t.eq('3 parcelas criadas', jsonb_array_length(res->'ids'), 3);
  perform t.eq('parcelas contam como 1', (my_usage()->>'used_today')::int, 4);
  perform t.eq('mesma série', (select count(distinct series_id) from expenses where description='TV')::int, 1);
end $body$;

-- ===== Saldo: bate com o pacote core (packages/core) =====
-- Cenário: no grupo (Ana, Convidado, Bia), Ana paga 100,00 dividido por 3 → 33,34 / 33,33 / 33,33 (centavo para o primeiro).
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare
  g2 uuid; ana uuid; gh uuid; bia uuid; code text; r record;
  sh jsonb;
begin
  g2 := create_group('Trio', 'BRL', 'Ana');
  gh := add_guest_member(g2, 'Gui');
  code := create_invite(g2);
  perform set_config('t.g2', g2::text, false);
  perform set_config('t.code2', code, false);
end $body$;
select t.login('00000000-0000-0000-0000-00000000000b');
do $body$ begin perform join_group(current_setting('t.code2'), 'Bia'); end $body$;
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare
  g2 uuid := current_setting('t.g2')::uuid;
  ana uuid := (select id from group_members where group_id=g2 and display_name='Ana');
  gui uuid := (select id from group_members where group_id=g2 and display_name='Gui');
  bia uuid := (select id from group_members where group_id=g2 and display_name='Bia');
  r record; tot bigint;
begin
  perform create_expense(g2, ana, 'Jantar', 'BRL', 1, null, '', jsonb_build_array(jsonb_build_object(
    'amount_minor',10000,'amount_base_minor',10000,'spent_on','2020-05-01','shares', jsonb_build_array(
      jsonb_build_object('member_id',ana,'share_base_minor',3334),
      jsonb_build_object('member_id',gui,'share_base_minor',3333),
      jsonb_build_object('member_id',bia,'share_base_minor',3333)))));
  perform t.eq('saldo Ana', (select net_minor from get_balances(g2) where display_name='Ana'), 6666::bigint);
  perform t.eq('saldo Gui', (select net_minor from get_balances(g2) where display_name='Gui'), -3333::bigint);
  perform t.eq('saldo Bia', (select net_minor from get_balances(g2) where display_name='Bia'), -3333::bigint);
  perform t.eq('soma dos saldos é zero', (select sum(net_minor) from get_balances(g2))::bigint, 0::bigint);

  -- Bia acerta 33,33 com Ana; despesa futura e excluída não entram
  perform create_settlement(g2, bia, ana, 3333, 'BRL', 1, 3333, '2020-05-02');
  perform create_expense(g2, ana, 'Futura', 'BRL', 1, null, '', jsonb_build_array(jsonb_build_object(
    'amount_minor',9000,'amount_base_minor',9000,'spent_on',(current_date+90)::text,'shares', jsonb_build_array(
      jsonb_build_object('member_id',ana,'share_base_minor',4500),jsonb_build_object('member_id',bia,'share_base_minor',4500)))));
  perform t.eq('Bia quitou', (select net_minor from get_balances(g2) where display_name='Bia'), 0::bigint);
  perform t.eq('futura não entra', (select net_minor from get_balances(g2) where display_name='Ana'), 3333::bigint);

  -- convidado assume uma conta real (Caio entra no lugar do Gui e mantém o saldo)
  perform set_config('t.code3', create_invite(g2), false);
  perform set_config('t.gui', gui::text, false);
end $body$;
select t.login('00000000-0000-0000-0000-00000000000c');
do $body$
declare g2 uuid := current_setting('t.g2')::uuid;
begin
  perform join_group(current_setting('t.code3'), 'Caio', current_setting('t.gui')::uuid);
  perform t.eq('Caio assumiu o lugar do Gui e herdou o saldo', (select net_minor from get_balances(g2) where display_name='Caio'), -3333::bigint);
end $body$;

-- Duda (outra pessoa) tenta assumir o lugar que o Caio já ocupa
select t.login('00000000-0000-0000-0000-00000000000d');
select t.fails('não dá para assumir lugar já ocupado',
  format($f$select join_group(%L,'Duda',%L)$f$, current_setting('t.code3'), current_setting('t.gui')), 'INVALID:claim');

-- ===== Conflito de versão e exclusão de conta =====
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare
  g2 uuid := current_setting('t.g2')::uuid;
  ana uuid := (select id from group_members where group_id=g2 and display_name='Ana');
  bia uuid := (select id from group_members where group_id=g2 and display_name='Bia');
  e uuid := (select id from expenses where description='Jantar'); row jsonb;
begin
  row := jsonb_build_object('amount_minor',10000,'amount_base_minor',10000,'spent_on','2020-05-01','shares', jsonb_build_array(
      jsonb_build_object('member_id',ana,'share_base_minor',5000),jsonb_build_object('member_id',bia,'share_base_minor',5000)));
  perform t.eq('edição devolve versão 2', update_expense(e, 1, ana, 'Jantar', 'BRL', 1, null, '', row), 2);
  perform t.fails('versão antiga dá conflito',
    format($f$select update_expense(%L, 1, %L, 'Jantar', 'BRL', 1, null, '', %L::jsonb)$f$, e, ana, row::text), 'CONFLICT');
end $body$;

select t.login('00000000-0000-0000-0000-00000000000c');
select delete_account();
select t.logout();
do $body$
begin
  perform t.eq('conta do Caio apagada', (select count(*) from auth.users where email='caio@x')::int, 0);
  perform t.eq('Caio virou convidado (nome e saldo ficam)', (select count(*) from group_members where display_name='Caio' and user_id is null)::int, 1);
end $body$;
