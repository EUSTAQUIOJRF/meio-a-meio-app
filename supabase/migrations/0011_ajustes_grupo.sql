-- Ajustes do grupo: renomear, trocar a moeda principal (só se ainda não há lançamentos) e excluir.
-- Só o criador (owner) faz isso. Erros: NOT_MEMBER, FORBIDDEN, INVALID:name|currency|has_data.

create or replace function public._require_owner(p_group uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_member(p_group);
  if not exists (select 1 from group_members where group_id = p_group and user_id = public._uid() and role = 'owner') then
    raise exception 'FORBIDDEN' using errcode = 'P0001';
  end if;
end $$;
revoke all on function public._require_owner(uuid) from public, anon, authenticated;

create or replace function public.rename_group(p_group uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare n text := btrim(coalesce(p_name, ''));
begin
  perform public._require_owner(p_group);
  if char_length(n) < 1 or char_length(n) > 80 then raise exception 'INVALID:name' using errcode = 'P0001'; end if;
  update groups set name = n where id = p_group;
end $$;

-- A moeda principal só muda enquanto o grupo está vazio: os valores já lançados estão na moeda antiga.
create or replace function public.set_group_currency(p_group uuid, p_currency text) returns void
language plpgsql security definer set search_path = public as $$
declare c text := upper(btrim(coalesce(p_currency, '')));
begin
  perform public._require_owner(p_group);
  if c !~ '^[A-Z]{3}$' then raise exception 'INVALID:currency' using errcode = 'P0001'; end if;
  if exists (select 1 from expenses where group_id = p_group and deleted_at is null)
     or exists (select 1 from settlements where group_id = p_group and deleted_at is null) then
    raise exception 'INVALID:has_data' using errcode = 'P0001';
  end if;
  update groups set base_currency = c where id = p_group;
end $$;

-- Exclui o grupo inteiro (membros, despesas, acertos, categorias e convites vão junto). Não dá para desfazer.
create or replace function public.delete_group(p_group uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_owner(p_group);
  -- despesas e acertos apontam para os membros: saem primeiro (as partes das despesas vão em cascata)
  delete from expenses where group_id = p_group;
  delete from settlements where group_id = p_group;
  delete from groups where id = p_group;
end $$;

revoke all on function public.rename_group(uuid, text), public.set_group_currency(uuid, text), public.delete_group(uuid) from public, anon;
grant execute on function public.rename_group(uuid, text), public.set_group_currency(uuid, text), public.delete_group(uuid) to authenticated;
