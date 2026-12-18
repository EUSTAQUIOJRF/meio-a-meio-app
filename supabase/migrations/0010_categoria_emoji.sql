-- Emoji opcional por categoria (a coluna categories.emoji já existe). Troca save_category por uma versão com emoji.
drop function if exists public.save_category(uuid, uuid, text);

create or replace function public.save_category(p_group uuid, p_id uuid, p_name text, p_emoji text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare n text := btrim(coalesce(p_name, '')); em text := nullif(btrim(coalesce(p_emoji, '')), ''); r uuid;
begin
  perform public._require_member(p_group);
  if char_length(n) < 1 or char_length(n) > 40 then raise exception 'INVALID:name' using errcode = 'P0001'; end if;
  if em is not null and char_length(em) > 8 then raise exception 'INVALID:emoji' using errcode = 'P0001'; end if;
  if exists (select 1 from categories where group_id = p_group and lower(name) = lower(n) and id is distinct from p_id) then
    raise exception 'INVALID:duplicate' using errcode = 'P0001';
  end if;
  if p_id is null then
    insert into categories(group_id, name, emoji) values (p_group, n, em) returning id into r;
  else
    update categories set name = n, emoji = em where id = p_id and group_id = p_group returning id into r;
    if r is null then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  end if;
  return r;
end $$;

revoke all on function public.save_category(uuid, uuid, text, text) from public, anon;
grant execute on function public.save_category(uuid, uuid, text, text) to authenticated;
