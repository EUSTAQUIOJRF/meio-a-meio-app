\set ON_ERROR_STOP on
select t.logout();
insert into auth.users(id, email) values
 ('00000000-0000-0000-0000-00000000000e','eva@x'),
 ('00000000-0000-0000-0000-00000000000f','fabio@x');

-- Eva cria dois grupos: um com Fábio (conta) e outro só com um convidado
select t.login('00000000-0000-0000-0000-00000000000e');
do $body$
declare g1 uuid; g2 uuid; code text;
begin
  g1 := create_group('Com Fabio', 'BRL', 'Eva');
  g2 := create_group('So convidado', 'BRL', 'Eva');
  perform add_guest_member(g2, 'Gui');
  code := create_invite(g1);
  perform set_config('t.g1_70', g1::text, false);
  perform set_config('t.g2_70', g2::text, false);
  perform set_config('t.code70', code, false);
end $body$;
select t.login('00000000-0000-0000-0000-00000000000f');
do $body$ begin perform join_group(current_setting('t.code70'), 'Fabio'); end $body$;

select t.login('00000000-0000-0000-0000-00000000000e');
select delete_account();
select t.logout();
do $body$
declare g1 uuid := current_setting('t.g1_70')::uuid; g2 uuid := current_setting('t.g2_70')::uuid;
begin
  perform t.eq('conta da Eva apagada', (select count(*) from auth.users where email='eva@x')::int, 0);
  perform t.eq('Fábio virou dono do grupo', (select role from group_members where group_id = g1 and display_name = 'Fabio'), 'owner');
  perform t.eq('Eva ficou como convidada sem dono', (select role from group_members where group_id = g1 and display_name = 'Eva'), 'member');
  perform t.eq('grupo só com convidado foi excluído', (select count(*) from groups where id = g2)::int, 0);
end $body$;
-- Fábio agora consegue administrar o grupo
select t.login('00000000-0000-0000-0000-00000000000f');
do $body$ begin perform rename_group(current_setting('t.g1_70')::uuid, 'Renomeado por Fabio'); end $body$;
