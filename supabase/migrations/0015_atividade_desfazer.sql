-- Histórico de atividades do grupo + desfazer exclusão de despesa.
create table if not exists public.activity (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups(id) on delete cascade,
  actor      uuid references public.profiles(id) on delete set null,
  kind       text not null,
  entity_id  uuid,
  series_id  uuid,
  data       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_group_time on public.activity(group_id, created_at desc);
alter table public.activity enable row level security;
drop policy if exists activity_select on public.activity;
create policy activity_select on public.activity for select to authenticated using (public.is_member(group_id));
grant select on public.activity to authenticated;

create or replace function public._log_expense() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text; e public.expenses;
begin
  if tg_op = 'INSERT' then
    k := 'expense_added'; e := new;
  else
    e := new;
    if old.deleted_at is null and new.deleted_at is not null then k := 'expense_deleted';
    elsif old.deleted_at is not null and new.deleted_at is null then k := 'expense_restored';
    elsif (old.description, old.amount_minor, old.paid_by, old.spent_on, old.category_id, old.notes, old.currency)
          is distinct from (new.description, new.amount_minor, new.paid_by, new.spent_on, new.category_id, new.notes, new.currency)
      then k := 'expense_edited';
    else return null; end if;
  end if;
  -- parcelas: um registro por série (as N linhas entram juntas)
  if e.series_id is not null and exists (
       select 1 from activity a where a.group_id = e.group_id and a.kind = k and a.series_id = e.series_id
          and a.created_at > now() - interval '30 seconds') then
    return null;
  end if;
  insert into activity(group_id, actor, kind, entity_id, series_id, data)
  values (e.group_id, auth.uid(), k, e.id, e.series_id,
          jsonb_build_object('description', e.description, 'amount_minor', e.amount_minor, 'currency', e.currency,
                             'amount_base_minor', e.amount_base_minor, 'series_total', e.series_total));
  return null;
end $$;

drop trigger if exists expenses_log on public.expenses;
create trigger expenses_log after insert or update on public.expenses for each row execute function public._log_expense();

create or replace function public._log_settlement() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if tg_op = 'INSERT' then k := 'settled';
  elsif old.deleted_at is null and new.deleted_at is not null then k := 'settle_undone';
  else return null; end if;
  insert into activity(group_id, actor, kind, entity_id, data)
  values (new.group_id, auth.uid(), k, new.id,
          jsonb_build_object('from', new.from_member, 'to', new.to_member, 'amount_base_minor', new.amount_base_minor));
  return null;
end $$;

drop trigger if exists settlements_log on public.settlements;
create trigger settlements_log after insert or update on public.settlements for each row execute function public._log_settlement();

-- Desfazer exclusão (uma despesa ou todas as parcelas de uma série).
create or replace function public.restore_expenses(p_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid; n int;
begin
  perform public._uid();
  if p_ids is null or array_length(p_ids, 1) is null or array_length(p_ids, 1) > 60 then raise exception 'INVALID:ids'; end if;
  if (select count(distinct group_id) from expenses where id = any(p_ids)) <> 1 then raise exception 'NOT_FOUND'; end if;
  select distinct group_id into g from expenses where id = any(p_ids);
  perform public._require_member(g);
  update expenses set deleted_at = null, version = version + 1, updated_at = now()
   where id = any(p_ids) and deleted_at is not null;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'NOT_FOUND'; end if;
end $$;

revoke all on function public.restore_expenses(uuid[]) from public, anon;
grant execute on function public.restore_expenses(uuid[]) to authenticated;
