-- Criar, renomear e apagar categorias do grupo (qualquer membro).
create or replace function public.save_category(p_group uuid, p_id uuid, p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare n text := btrim(coalesce(p_name, '')); r uuid;
begin
  perform public._require_member(p_group);
  if char_length(n) < 1 or char_length(n) > 40 then raise exception 'INVALID:name' using errcode = 'P0001'; end if;
  if exists (select 1 from categories where group_id = p_group and lower(name) = lower(n) and id is distinct from p_id) then
    raise exception 'INVALID:duplicate' using errcode = 'P0001';
  end if;
  if p_id is null then
    insert into categories(group_id, name) values (p_group, n) returning id into r;
  else
    update categories set name = n where id = p_id and group_id = p_group returning id into r;
    if r is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  end if;
  return r;
end $$;

-- Apagar: as despesas dessa categoria ficam sem categoria (on delete set null).
create or replace function public.delete_category(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  select group_id into g from categories where id = p_id;
  if g is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  perform public._require_member(g);
  delete from categories where id = p_id;
end $$;

revoke all on function public.save_category(uuid, uuid, text), public.delete_category(uuid) from public, anon;
grant execute on function public.save_category(uuid, uuid, text), public.delete_category(uuid) to authenticated;
