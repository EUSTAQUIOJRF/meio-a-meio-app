-- Segurança por linha. Leitura: só membros do grupo. Escrita direta: nenhuma (só pelas funções).

create function public.is_member(p_group uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members
                  where group_id = p_group and user_id = auth.uid());
$$;

create function public.is_premium(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.entitlements
                  where user_id = p_user and plan = 'premium'
                    and (expires_at is null or expires_at > now()));
$$;

alter table public.profiles       enable row level security;
alter table public.groups         enable row level security;
alter table public.group_members  enable row level security;
alter table public.categories     enable row level security;
alter table public.expenses       enable row level security;
alter table public.expense_shares enable row level security;
alter table public.settlements    enable row level security;
alter table public.entitlements   enable row level security;
alter table public.usage_daily    enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon;

create policy profiles_own_select on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
grant select on public.profiles to authenticated;
grant update (display_name, timezone, locale) on public.profiles to authenticated;

create policy groups_member_select on public.groups for select to authenticated using (public.is_member(id));
create policy members_select on public.group_members for select to authenticated using (public.is_member(group_id));
create policy categories_select on public.categories for select to authenticated using (public.is_member(group_id));
create policy expenses_select on public.expenses for select to authenticated using (public.is_member(group_id));
create policy shares_select on public.expense_shares for select to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id and public.is_member(e.group_id)));
create policy settlements_select on public.settlements for select to authenticated using (public.is_member(group_id));
create policy entitlements_own_select on public.entitlements for select to authenticated using (user_id = auth.uid());
create policy usage_own_select on public.usage_daily for select to authenticated using (user_id = auth.uid());

grant select on public.groups, public.group_members, public.categories, public.expenses,
                public.expense_shares, public.settlements, public.entitlements, public.usage_daily
  to authenticated;
-- Sem INSERT/UPDATE/DELETE nas demais tabelas: tudo passa pelas funções do arquivo 0003.

-- As políticas acima chamam estas funções com o usuário logado.
grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.is_premium(uuid) to authenticated;
