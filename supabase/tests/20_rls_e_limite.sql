\set ON_ERROR_STOP on
create table t.ids(name text primary key, id uuid);
grant select, insert on t.ids to authenticated;

-- ===== Ana cria o grupo e convida Bia =====
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare g uuid; code text; ghost uuid;
begin
  g := create_group('Casa', 'brl', 'Ana');
  insert into t.ids values ('g1', g);
  ghost := add_guest_member(g, 'Convidado');
  insert into t.ids values ('ghost', ghost);
  code := create_invite(g);
  insert into t.ids select 'code_'||code, g;
  perform set_config('t.code', code, false);
  perform t.eq('código de convite tem 16 caracteres', length(code), 16);
end $body$;

select t.login('00000000-0000-0000-0000-00000000000b');
do $body$ begin perform join_group(current_setting('t.code'), 'Bia'); end $body$;
select t.fails('convite inválido', $$select join_group('naoexiste','X')$$, 'INVALID:invite');

-- ===== Caio (de fora) não enxerga nada do grupo =====
select t.login('00000000-0000-0000-0000-00000000000c');
do $body$
declare g uuid := (select id from t.ids where name='g1');
begin
  perform t.eq('Caio não vê grupos', (select count(*) from groups)::int, 0);
  perform t.eq('Caio não vê membros', (select count(*) from group_members)::int, 0);
  perform t.fails('Caio não cria despesa em grupo alheio',
    format($f$select create_expense(%L, %L, 'x', 'BRL', 1, null, '', '[]')$f$, g, g), 'NOT_MEMBER');
  perform t.fails('Caio não vê saldo de grupo alheio', format($f$select * from get_balances(%L)$f$, g), 'NOT_MEMBER');
  perform t.fails('Caio não convida para grupo alheio', format($f$select create_invite(%L)$f$, g), 'NOT_MEMBER');
  perform t.fails('escrita direta em groups é negada', $$insert into groups(name,base_currency) values ('x','BRL')$$, 'permission denied');
  perform t.fails('escrita direta em expenses é negada', $$delete from expenses$$, 'permission denied');
  perform t.fails('ninguém altera o próprio plano', $$update entitlements set plan='premium'$$, 'permission denied');
  perform t.fails('ninguém lê convites direto', $$select * from invites$$, 'permission denied');
  perform t.fails('funções internas fechadas', $$select _uid()$$, 'permission denied');
end $body$;
select t.logout();

-- anon não executa nada
set role anon;
select t.fails('anon não cria grupo', $$select create_group('x','BRL','y')$$, 'permission denied');
reset role;

-- ===== Limite diário: 3 por dia no grátis =====
select t.login('00000000-0000-0000-0000-00000000000a');
do $body$
declare
  g uuid := (select id from t.ids where name='g1');
  ana uuid := (select id from group_members where group_id=g and display_name='Ana');
  bia uuid := (select id from group_members where group_id=g and display_name='Bia');
  rows1 jsonb;
  sql text;
begin
  rows1 := jsonb_build_array(jsonb_build_object('amount_minor',10001,'amount_base_minor',10001,'spent_on',current_date,
     'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',5001),
                                 jsonb_build_object('member_id',bia,'share_base_minor',5000))));
  sql := format($f$select create_expense(%L,%L,'Mercado','BRL',1,null,'',%L::jsonb)$f$, g, ana, rows1::text);
  execute sql; execute sql; execute sql;
  perform t.eq('3 lançamentos criados', (select (my_usage()->>'used_today')::int), 3);
  perform t.fails('4º lançamento do dia é barrado', sql, 'DAILY_LIMIT');
  perform t.eq('o 4º não foi gravado', (select count(*) from expenses)::int, 3);
  perform t.eq('contador continua 3', (select (my_usage()->>'used_today')::int), 3);
  perform t.eq('limite informado', (select (my_usage()->>'daily_limit')::int), 3);

  -- editar e excluir não contam; acerto não conta
  perform update_expense((select id from expenses limit 1), 1, ana, 'Mercado 2', 'BRL', 1, null, '', rows1->0);
  perform delete_expense((select id from expenses order by created_at limit 1));
  perform create_settlement(g, bia, ana, 1000, 'BRL', 1, 1000, current_date);
  perform t.eq('editar/excluir/acertar não contam', (select (my_usage()->>'used_today')::int), 3);

  -- recursos premium
  perform t.fails('parcelas exigem premium',
    format($f$select create_expense(%L,%L,'TV','BRL',1,null,'',%L::jsonb)$f$, g, ana, (rows1 || rows1)::text), 'PREMIUM_REQUIRED:installments');
  perform t.fails('outra moeda exige premium',
    format($f$select create_expense(%L,%L,'Hotel','USD',5,null,'',%L::jsonb)$f$, g, ana,
      jsonb_build_array(jsonb_build_object('amount_minor',1000,'amount_base_minor',5000,'spent_on',current_date,
        'shares', jsonb_build_array(jsonb_build_object('member_id',ana,'share_base_minor',2500),
                                    jsonb_build_object('member_id',bia,'share_base_minor',2500))))::text),
    'PREMIUM_REQUIRED:multicurrency');
end $body$;

-- ===== Validações do servidor =====
do $body$
declare
  g uuid := (select id from t.ids where name='g1');
  ana uuid := (select id from group_members where group_id=g and display_name='Ana');
  bia uuid := (select id from group_members where group_id=g and display_name='Bia');
  bad jsonb;
begin
  -- como o limite grátis já acabou hoje, as validações abaixo rodam com premium (ver 30_premium)
  null;
end $body$;
select t.logout();
