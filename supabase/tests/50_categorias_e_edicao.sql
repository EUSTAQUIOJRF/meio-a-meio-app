-- ===== Categorias padrão e edição de despesa =====
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare g uuid; g2 uuid; ana uuid; bia uuid; cat_a uuid; cat_other uuid; e uuid; v int; sh jsonb;
begin
  g := create_group('Cat', 'BRL', 'Ana');
  g2 := create_group('Outro', 'BRL', 'Ana');
  bia := add_guest_member(g, 'Bia');
  select id into ana from group_members where group_id = g and user_id = '00000000-0000-0000-0000-00000000000a';
  perform t.eq('grupo novo ganha 8 categorias', (select count(*) from categories where group_id = g)::int, 8);
  perform t.eq('inclui groceries', (select count(*) from categories where group_id = g and name = 'groceries')::int, 1);
  select id into cat_a from categories where group_id = g and name = 'groceries';
  select id into cat_other from categories where group_id = g2 and name = 'groceries';

  sh := jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',6000),
                          jsonb_build_object('member_id',bia,'share_base_minor',4000));
  perform create_expense(g, ana, 'Mercado', 'BRL', 1, cat_a, 'obs', jsonb_build_array(
        jsonb_build_object('amount_minor',10000,'amount_base_minor',10000,'spent_on',current_date,'shares',sh)));
  select id into e from expenses where group_id = g limit 1;
  perform t.eq('categoria gravada', (select category_id from expenses where id = e), cat_a);

  -- edição: nova descrição, valor, divisão 70/30 e data
  sh := jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',9100),
                          jsonb_build_object('member_id',bia,'share_base_minor',3900));
  v := update_expense(e, 1, bia, 'Mercado grande', 'BRL', 1, null, 'obs', jsonb_build_object(
        'amount_minor',13000,'amount_base_minor',13000,'spent_on',current_date - 1,'shares',sh));
  perform t.eq('versão subiu', v, 2);
  perform t.eq('descrição editada', (select description from expenses where id = e), 'Mercado grande');
  perform t.eq('quem pagou editado', (select paid_by from expenses where id = e), bia);
  perform t.eq('categoria removida', (select category_id from expenses where id = e) is null, true);
  perform t.eq('partes novas', (select share_base_minor from expense_shares where expense_id = e and member_id = ana)::int, 9100);
  perform t.eq('saldo da Ana depois da edição', (select net_minor from get_balances(g) where member_id = ana)::int, -9100);
  perform t.eq('saldo da Bia depois da edição', (select net_minor from get_balances(g) where member_id = bia)::int, 9100);

  perform t.fails('versão antiga dá conflito',
    format($f$select update_expense(%L,1,%L,'x','BRL',1,null,'',%L::jsonb)$f$, e, ana,
      jsonb_build_object('amount_minor',100,'amount_base_minor',100,'spent_on',current_date,
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',100)))::text),
    'CONFLICT');
  perform t.fails('categoria de outro grupo',
    format($f$select update_expense(%L,2,%L,'x','BRL',1,%L,'',%L::jsonb)$f$, e, ana, cat_other,
      jsonb_build_object('amount_minor',100,'amount_base_minor',100,'spent_on',current_date,
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',100)))::text),
    'INVALID:category');
  perform t.fails('edição com partes que não somam',
    format($f$select update_expense(%L,2,%L,'x','BRL',1,null,'',%L::jsonb)$f$, e, ana,
      jsonb_build_object('amount_minor',100,'amount_base_minor',100,'spent_on',current_date,
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',99)))::text),
    'INVALID:shares_sum');
  perform set_config('t.cg', g::text, false);
end $body$;

-- quem não é do grupo não vê as categorias nem edita
select t.login('00000000-0000-0000-0000-00000000000c');
do $body$
begin
  perform t.eq('estranho não vê categorias', (select count(*) from categories where group_id = current_setting('t.cg')::uuid)::int, 0);
  perform t.fails('estranho não chama _seed_categories',
    format($f$select _seed_categories(%L)$f$, current_setting('t.cg')), 'permission denied');
end $body$;
select t.logout();

-- ===== 0009: criar / renomear / apagar categoria =====
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare g uuid; c uuid; m1 uuid; cnt int; msg text;
begin
  g := create_group('Cat9', 'BRL', 'Ana');
  c := save_category(g, null, 'Pets');
  perform t.eq('categoria nova = 9', (select count(*) from categories where group_id = g)::int, 9);
  perform save_category(g, c, 'Animais', '🐶');
  perform t.eq('renomeou', (select name from categories where id = c), 'Animais');
  perform t.eq('emoji salvo', (select emoji from categories where id = c), '🐶');
  begin perform save_category(g, null, 'Longo', '123456789'); msg := 'aceitou'; exception when others then msg := sqlerrm; end;
  perform t.eq('emoji grande barrado', msg, 'INVALID:emoji');
  begin perform save_category(g, null, 'animais'); msg := 'aceitou'; exception when others then msg := sqlerrm; end;
  perform t.eq('duplicada barrada', msg, 'INVALID:duplicate');
  begin perform save_category(g, null, '   '); msg := 'aceitou'; exception when others then msg := sqlerrm; end;
  perform t.eq('vazia barrada', msg, 'INVALID:name');
  select id into m1 from group_members where group_id = g limit 1;
  perform create_expense(g, m1, 'Racao', 'BRL', 1, c, '', jsonb_build_array(jsonb_build_object(
        'amount_minor',1000,'amount_base_minor',1000,'spent_on',current_date,
        'shares', jsonb_build_array(jsonb_build_object('member_id',m1,'share_base_minor',1000)))));
  perform delete_category(c);
  perform t.eq('despesa ficou sem categoria', (select category_id from expenses where group_id = g and description = 'Racao') is null, true);
end $body$;
select t.login('00000000-0000-0000-0000-00000000000b');
do $body$
declare g uuid; msg text;
begin
  select id into g from groups where name = 'Cat9';
  begin perform save_category(g, null, 'Invasor'); msg := 'aceitou'; exception when others then msg := sqlerrm; end;
  perform t.eq('estranho nao cria categoria', msg, 'NOT_MEMBER');
end $body$;
