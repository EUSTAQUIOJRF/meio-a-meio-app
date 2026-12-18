-- Chave Pix opcional no perfil; só os membros de um grupo veem a chave dos outros membros desse grupo.
alter table public.profiles add column if not exists pix_key text;

create or replace function public.set_pix_key(p_key text) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._uid(); k text := nullif(btrim(coalesce(p_key, '')), '');
begin
  if k is not null and char_length(k) > 77 then raise exception 'INVALID:pix'; end if;
  update profiles set pix_key = k where id = u;
end $$;

create or replace function public.my_pix() returns text
language sql stable security definer set search_path = public as $$
  select pix_key from profiles where id = public._uid();
$$;

create or replace function public.group_pix(p_group uuid) returns table(member_id uuid, pix_key text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_member(p_group);
  return query
    select gm.id, p.pix_key from group_members gm join profiles p on p.id = gm.user_id
     where gm.group_id = p_group and p.pix_key is not null;
end $$;

revoke all on function public.set_pix_key(text), public.my_pix(), public.group_pix(uuid) from public, anon;
grant execute on function public.set_pix_key(text), public.my_pix(), public.group_pix(uuid) to authenticated;
