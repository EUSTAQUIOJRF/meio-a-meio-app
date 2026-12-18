-- Chave Pix de convidados (sem conta): qualquer membro do grupo pode cadastrar/corrigir.
alter table public.group_members add column if not exists pix_key text;

create or replace function public.set_guest_pix(p_member uuid, p_key text) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid; uid uuid; k text := nullif(btrim(coalesce(p_key, '')), '');
begin
  select group_id, user_id into g, uid from group_members where id = p_member;
  if g is null then raise exception 'NOT_FOUND'; end if;
  perform public._require_member(g);
  if uid is not null then raise exception 'FORBIDDEN'; end if;   -- quem tem conta cadastra a própria chave
  if k is not null and char_length(k) > 77 then raise exception 'INVALID:pix'; end if;
  update group_members set pix_key = k where id = p_member;
end $$;

-- ao vincular uma conta a um convidado, vale a chave do perfil
create or replace function public.group_pix(p_group uuid) returns table(member_id uuid, pix_key text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_member(p_group);
  return query
    select gm.id, case when gm.user_id is null then gm.pix_key else p.pix_key end
      from group_members gm left join profiles p on p.id = gm.user_id
     where gm.group_id = p_group
       and (case when gm.user_id is null then gm.pix_key else p.pix_key end) is not null;
end $$;

revoke all on function public.set_guest_pix(uuid, text) from public, anon;
grant execute on function public.set_guest_pix(uuid, text) to authenticated;
