-- Funções de escrita e leitura. Todas "security definer": rodam com permissão do dono
-- e fazem as próprias verificações. Erros usam mensagens fixas que o app traduz:
--   NOT_AUTHENTICATED, NOT_MEMBER, DAILY_LIMIT, PREMIUM_REQUIRED:<recurso>,
--   INVALID:<motivo>, CONFLICT, NOT_FOUND

create function public.free_daily_limit() returns int language sql immutable as $$ select 2 $$;

create function public._uid() returns uuid language plpgsql stable as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'NOT_AUTHENTICATED' using errcode = 'P0001'; end if;
  return u;
end $$;

create function public._require_member(p_group uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from group_members where group_id = p_group and user_id = public._uid()) then
    raise exception 'NOT_MEMBER' using errcode = 'P0001';
  end if;
end $$;

-- Valida uma linha de lançamento: moeda/cotação, conversão, partes e membros.
create function public._check_row(p_group uuid, p_base text, p_currency text, p_rate numeric,
                                  p_amount bigint, p_amount_base bigint, p_shares jsonb)
returns void language plpgsql stable security definer set search_path = public as $$
declare total bigint := 0; n int := 0; bad int;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID:amount' using errcode = 'P0001'; end if;
  if p_currency = p_base and p_rate <> 1 then raise exception 'INVALID:rate_base' using errcode = 'P0001'; end if;
  if p_amount_base <> round(p_amount * p_rate) then raise exception 'INVALID:amount_base' using errcode = 'P0001'; end if;
  if p_shares is null or jsonb_typeof(p_shares) <> 'array' or jsonb_array_length(p_shares) = 0 then
    raise exception 'INVALID:shares' using errcode = 'P0001';
  end if;
  select coalesce(sum((s->>'share_base_minor')::bigint), 0), count(*), count(distinct s->>'member_id')
    into total, n, bad from jsonb_array_elements(p_shares) s;
  if n <> bad then raise exception 'INVALID:shares_duplicate' using errcode = 'P0001'; end if;
  if total <> p_amount_base then raise exception 'INVALID:shares_sum' using errcode = 'P0001'; end if;
  if exists (select 1 from jsonb_array_elements(p_shares) s where (s->>'share_base_minor')::bigint < 0) then
    raise exception 'INVALID:shares_negative' using errcode = 'P0001';
  end if;
  if exists (select 1 from jsonb_array_elements(p_shares) s
              where not exists (select 1 from group_members m
                                 where m.id = (s->>'member_id')::uuid and m.group_id = p_group)) then
    raise exception 'INVALID:shares_member' using errcode = 'P0001';
  end if;
end $$;

create function public._check_date(p_date date) returns void language plpgsql immutable as $$
begin
  if p_date is null or p_date < date '2000-01-01' or p_date > current_date + 2200 then
    raise exception 'INVALID:date' using errcode = 'P0001';
  end if;
end $$;

-- ---------- grupos ----------

create function public.create_group(p_name text, p_base_currency text, p_my_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare u uuid := public._uid(); g uuid;
begin
  insert into groups(name, base_currency, created_by) values (p_name, upper(p_base_currency), u) returning id into g;
  insert into group_members(group_id, user_id, display_name, role) values (g, u, p_my_name, 'owner');
  return g;
end $$;

-- Convidado sem conta: existe só pelo nome.
create function public.add_guest_member(p_group uuid, p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  perform public._require_member(p_group);
  if (select count(*) from group_members where group_id = p_group) >= 50 then
    raise exception 'INVALID:too_many_members' using errcode = 'P0001';
  end if;
  insert into group_members(group_id, display_name) values (p_group, p_name) returning id into m;
  return m;
end $$;

-- ---------- lançamentos ----------

-- p_rows: [{amount_minor, amount_base_minor, spent_on, shares:[{member_id, share_base_minor}]}]
-- Uma linha = despesa simples. Várias linhas = parcelas mensais (conta como UM lançamento no limite diário).
create function public.create_expense(p_group uuid, p_paid_by uuid, p_description text, p_currency text,
                                      p_rate numeric, p_category uuid, p_notes text, p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  u uuid := public._uid(); base text; premium boolean; tz text; d date; c int;
  n int; i int := 0; r jsonb; sid uuid; ids uuid[] := '{}'; eid uuid; s jsonb;
begin
  perform public._require_member(p_group);
  select base_currency into base from groups where id = p_group;
  premium := public.is_premium(u);
  n := coalesce(jsonb_array_length(p_rows), 0);
  if n < 1 or n > 60 then raise exception 'INVALID:rows' using errcode = 'P0001'; end if;
  if not exists (select 1 from group_members where id = p_paid_by and group_id = p_group) then
    raise exception 'INVALID:paid_by' using errcode = 'P0001';
  end if;
  if p_category is not null and not exists (select 1 from categories where id = p_category and group_id = p_group) then
    raise exception 'INVALID:category' using errcode = 'P0001';
  end if;
  if not premium and n > 1 then raise exception 'PREMIUM_REQUIRED:installments' using errcode = 'P0001'; end if;
  if not premium and p_currency <> base then raise exception 'PREMIUM_REQUIRED:multicurrency' using errcode = 'P0001'; end if;

  for r in select * from jsonb_array_elements(p_rows) loop
    perform public._check_date((r->>'spent_on')::date);
    perform public._check_row(p_group, base, p_currency, p_rate, (r->>'amount_minor')::bigint,
                              (r->>'amount_base_minor')::bigint, r->'shares');
  end loop;

  -- Limite diário: atômico, no fuso do usuário. Premium só registra o uso.
  select timezone into tz from profiles where id = u;
  d := (now() at time zone tz)::date;
  if premium then
    insert into usage_daily(user_id, day, count) values (u, d, 1)
      on conflict (user_id, day) do update set count = usage_daily.count + 1;
  else
    insert into usage_daily(user_id, day, count) values (u, d, 1)
      on conflict (user_id, day) do update set count = usage_daily.count + 1
      where usage_daily.count < public.free_daily_limit()
      returning count into c;
    if c is null then raise exception 'DAILY_LIMIT' using errcode = 'P0001'; end if;
  end if;

  if n > 1 then sid := gen_random_uuid(); end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    i := i + 1;
    insert into expenses(group_id, created_by, paid_by, description, amount_minor, currency, rate,
                         amount_base_minor, spent_on, category_id, notes, series_id, series_index, series_total)
    values (p_group, u, p_paid_by, p_description, (r->>'amount_minor')::bigint, p_currency, p_rate,
            (r->>'amount_base_minor')::bigint, (r->>'spent_on')::date, p_category, coalesce(p_notes, ''),
            sid, case when n > 1 then i end, case when n > 1 then n end)
    returning id into eid;
    for s in select * from jsonb_array_elements(r->'shares') loop
      insert into expense_shares(expense_id, member_id, share_base_minor)
      values (eid, (s->>'member_id')::uuid, (s->>'share_base_minor')::bigint);
    end loop;
    ids := ids || eid;
  end loop;
  return jsonb_build_object('ids', to_jsonb(ids));
end $$;

-- Edição não conta no limite. Precisa da versão que o app viu, para detectar conflito.
create function public.update_expense(p_id uuid, p_expected_version int, p_paid_by uuid, p_description text,
                                      p_currency text, p_rate numeric, p_category uuid, p_notes text, p_row jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare e expenses; base text; s jsonb; v int;
begin
  select * into e from expenses where id = p_id and deleted_at is null for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  perform public._require_member(e.group_id);
  if e.version <> p_expected_version then raise exception 'CONFLICT' using errcode = 'P0001'; end if;
  select base_currency into base from groups where id = e.group_id;
  if p_currency <> base and not public.is_premium(public._uid()) then
    raise exception 'PREMIUM_REQUIRED:multicurrency' using errcode = 'P0001';
  end if;
  if not exists (select 1 from group_members where id = p_paid_by and group_id = e.group_id) then
    raise exception 'INVALID:paid_by' using errcode = 'P0001';
  end if;
  if p_category is not null and not exists (select 1 from categories where id = p_category and group_id = e.group_id) then
    raise exception 'INVALID:category' using errcode = 'P0001';
  end if;
  perform public._check_date((p_row->>'spent_on')::date);
  perform public._check_row(e.group_id, base, p_currency, p_rate, (p_row->>'amount_minor')::bigint,
                            (p_row->>'amount_base_minor')::bigint, p_row->'shares');
  update expenses set paid_by = p_paid_by, description = p_description, amount_minor = (p_row->>'amount_minor')::bigint,
         currency = p_currency, rate = p_rate, amount_base_minor = (p_row->>'amount_base_minor')::bigint,
         spent_on = (p_row->>'spent_on')::date, category_id = p_category, notes = coalesce(p_notes, ''),
         version = version + 1, updated_at = now()
   where id = p_id returning version into v;
  delete from expense_shares where expense_id = p_id;
  for s in select * from jsonb_array_elements(p_row->'shares') loop
    insert into expense_shares(expense_id, member_id, share_base_minor)
    values (p_id, (s->>'member_id')::uuid, (s->>'share_base_minor')::bigint);
  end loop;
  return v;
end $$;

create function public.delete_expense(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  select group_id into g from expenses where id = p_id and deleted_at is null;
  if g is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  perform public._require_member(g);
  update expenses set deleted_at = now(), version = version + 1, updated_at = now() where id = p_id;
end $$;

-- Acerto não conta no limite diário (ninguém fica impedido de quitar uma dívida).
create function public.create_settlement(p_group uuid, p_from uuid, p_to uuid, p_amount_minor bigint,
                                         p_currency text, p_rate numeric, p_amount_base_minor bigint, p_settled_on date)
returns uuid language plpgsql security definer set search_path = public as $$
declare u uuid := public._uid(); base text; new_id uuid;
begin
  perform public._require_member(p_group);
  select base_currency into base from groups where groups.id = p_group;
  if p_currency <> base and not public.is_premium(u) then
    raise exception 'PREMIUM_REQUIRED:multicurrency' using errcode = 'P0001';
  end if;
  if p_currency = base and p_rate <> 1 then raise exception 'INVALID:rate_base' using errcode = 'P0001'; end if;
  if p_amount_minor <= 0 or p_amount_base_minor <> round(p_amount_minor * p_rate) then
    raise exception 'INVALID:amount_base' using errcode = 'P0001';
  end if;
  if p_from = p_to or (select count(*) from group_members where group_id = p_group and id in (p_from, p_to)) <> 2 then
    raise exception 'INVALID:members' using errcode = 'P0001';
  end if;
  perform public._check_date(p_settled_on);
  insert into settlements(group_id, created_by, from_member, to_member, amount_minor, currency, rate, amount_base_minor, settled_on)
  values (p_group, u, p_from, p_to, p_amount_minor, p_currency, p_rate, p_amount_base_minor, p_settled_on)
  returning settlements.id into new_id;
  return new_id;
end $$;

create function public.delete_settlement(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  select group_id into g from settlements where id = p_id and deleted_at is null;
  if g is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  perform public._require_member(g);
  update settlements set deleted_at = now() where id = p_id;
end $$;

-- ---------- leitura ----------

-- Saldo líquido por membro na moeda principal. Positivo = tem a receber. Mesma regra do pacote core:
-- ignora excluídos e datas futuras (no fuso do usuário).
create function public.get_balances(p_group uuid)
returns table(member_id uuid, display_name text, net_minor bigint)
language plpgsql stable security definer set search_path = public as $$
declare today date;
begin
  perform public._require_member(p_group);
  select (now() at time zone p.timezone)::date into today from profiles p where p.id = public._uid();
  return query
  with moves as (
    select e.paid_by as m, e.amount_base_minor as v from expenses e
      where e.group_id = p_group and e.deleted_at is null and e.spent_on <= today
    union all
    select s.member_id, -s.share_base_minor from expense_shares s join expenses e on e.id = s.expense_id
      where e.group_id = p_group and e.deleted_at is null and e.spent_on <= today
    union all
    select t.from_member, t.amount_base_minor from settlements t
      where t.group_id = p_group and t.deleted_at is null and t.settled_on <= today
    union all
    select t.to_member, -t.amount_base_minor from settlements t
      where t.group_id = p_group and t.deleted_at is null and t.settled_on <= today
  )
  select gm.id, gm.display_name, coalesce(sum(mv.v), 0)::bigint
    from group_members gm left join moves mv on mv.m = gm.id
   where gm.group_id = p_group
   group by gm.id, gm.display_name, gm.seq
   order by gm.seq;
end $$;

create function public.my_usage() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := public._uid(); tz text; d date; used int; prem boolean := public.is_premium(u);
begin
  select timezone into tz from profiles where id = u;
  d := (now() at time zone tz)::date;
  select coalesce(count, 0) into used from usage_daily where user_id = u and day = d;
  return jsonb_build_object('plan', case when prem then 'premium' else 'free' end,
                            'used_today', coalesce(used, 0),
                            'daily_limit', case when prem then null else public.free_daily_limit() end);
end $$;

-- Exclusão de conta (exigência das lojas). Seus lançamentos ficam no grupo; você vira um convidado sem conta.
create function public.delete_account() returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._uid();
begin
  delete from auth.users where id = u;   -- apaga perfil, plano e contador em cascata; membros viram convidados
end $$;

-- Permissões: só o que o app chama. As internas (_*) ficam fechadas.
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname not in ('is_member','is_premium','handle_new_user')
  loop
    execute format('revoke all on function %s from public, anon', f);
  end loop;
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in
              ('create_group','add_guest_member','create_expense','update_expense','delete_expense',
               'create_settlement','delete_settlement','get_balances','my_usage','delete_account','free_daily_limit')
  loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
