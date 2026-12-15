-- Convite por código/link. Quem tem o código entra no grupo (válido por 7 dias).
create table public.invites (
  code       text primary key,
  group_id   uuid not null references public.groups(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days'
);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;   -- ninguém lê códigos direto; só as funções

create function public.create_invite(p_group uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  perform public._require_member(p_group);
  c := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);   -- 16 caracteres hex, aleatório
  insert into invites(code, group_id, created_by) values (c, p_group, public._uid());
  return c;
end $$;

-- p_claim_member: assume o lugar de um convidado sem conta que já existe no grupo (mantém o histórico).
create function public.join_group(p_code text, p_name text, p_claim_member uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uuid := public._uid(); g uuid; m uuid;
begin
  select group_id into g from invites where code = p_code and expires_at > now();
  if g is null then raise exception 'INVALID:invite' using errcode = 'P0001'; end if;
  select id into m from group_members where group_id = g and user_id = u;
  if m is not null then return g; end if;
  if p_claim_member is not null then
    update group_members set user_id = u, display_name = p_name
     where id = p_claim_member and group_id = g and user_id is null returning id into m;
    if m is null then raise exception 'INVALID:claim' using errcode = 'P0001'; end if;
  else
    if (select count(*) from group_members where group_id = g) >= 50 then
      raise exception 'INVALID:too_many_members' using errcode = 'P0001';
    end if;
    insert into group_members(group_id, user_id, display_name) values (g, u, p_name);
  end if;
  return g;
end $$;

revoke all on function public.create_invite(uuid), public.join_group(text, text, uuid) from public, anon;
grant execute on function public.create_invite(uuid), public.join_group(text, text, uuid) to authenticated;
