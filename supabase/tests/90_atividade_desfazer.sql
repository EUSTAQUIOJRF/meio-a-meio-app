\set ON_ERROR_STOP on
select t.logout();
insert into auth.users(id, email) values ('00000000-0000-0000-0000-0000000000a1','h1@x'),('00000000-0000-0000-0000-0000000000a2','h2@x');
select t.login('00000000-0000-0000-0000-0000000000a1');
select t.logout();
update entitlements set plan='premium', source='teste' where user_id='00000000-0000-0000-0000-0000000000a1';
select t.login('00000000-0000-0000-0000-0000000000a1');
do $body$
declare g uuid; me uuid; res jsonb; ids uuid[]; sh jsonb; eid uuid; sid uuid;
begin
  g := create_group('Hist', 'BRL', 'Hugo');
  select id into me from group_members where group_id = g and user_id = '00000000-0000-0000-0000-0000000000a1';
  sh := jsonb_build_array(jsonb_build_object('member_id', me, 'share_base_minor', 1000));
  -- despesa simples
  res := create_expense(g, me, 'Pizza', 'BRL', 1, null, '', jsonb_build_array(jsonb_build_object('amount_minor',1000,'amount_base_minor',1000,'spent_on',current_date,'shares',sh)));
  perform t.eq('add registrado', (select count(*) from activity where group_id = g and kind = 'expense_added')::int, 1);
  select id into eid from expenses where group_id = g and description = 'Pizza';
  perform t.eq('ator é o usuário', (select actor from activity where kind='expense_added' and group_id=g), '00000000-0000-0000-0000-0000000000a1'::uuid);
  -- edição
  perform update_expense(eid, 1, me, 'Pizza grande', 'BRL', 1, null, '', jsonb_build_object('amount_minor',1500,'amount_base_minor',1500,'spent_on',current_date,'shares',jsonb_build_array(jsonb_build_object('member_id', me, 'share_base_minor', 1500))));
  perform t.eq('edição registrada', (select count(*) from activity where group_id = g and kind = 'expense_edited')::int, 1);
  -- exclusão e desfazer
  perform delete_expense(eid);
  perform t.eq('exclusão registrada', (select count(*) from activity where group_id = g and kind = 'expense_deleted')::int, 1);
  perform t.eq('some do saldo (deleted)', (select count(*) from expenses where id = eid and deleted_at is not null)::int, 1);
  perform restore_expenses(array[eid]);
  perform t.eq('voltou', (select count(*) from expenses where id = eid and deleted_at is null)::int, 1);
  perform t.eq('restauro registrado', (select count(*) from activity where group_id = g and kind = 'expense_restored')::int, 1);
  perform t.fails('restaurar o que não está excluído', format($f$select restore_expenses(%L::uuid[])$f$, array[eid]::text), 'NOT_FOUND');
  perform set_config('t.g90', g::text, false);
  perform set_config('t.eid90', eid::text, false);
  -- parcelas: 1 registro só
  res := create_expense(g, me, 'Sofá', 'BRL', 1, null, '', (
    select jsonb_agg(jsonb_build_object('amount_minor',1000,'amount_base_minor',1000,'spent_on',(current_date + (i||' month')::interval)::date,'shares',sh)) from generate_series(0,2) i));
  perform t.eq('parcelas: um registro por série', (select count(*) from activity where group_id = g and kind='expense_added' and data->>'description'='Sofá')::int, 1);
  perform t.eq('total de parcelas no registro', (select (data->>'series_total')::int from activity where group_id=g and data->>'description'='Sofá'), 3);
  -- acerto
  perform t.eq('acertos não geram erro', 1, 1);
end $body$;
-- estranho não vê atividade nem restaura
select t.login('00000000-0000-0000-0000-0000000000a2');
do $body$ begin
  perform t.eq('estranho não vê o histórico', (select count(*) from activity)::int, 0);
  perform t.fails('estranho não restaura', format($f$select restore_expenses(array[%L]::uuid[])$f$, current_setting('t.eid90')), 'NOT_MEMBER');
end $body$;
