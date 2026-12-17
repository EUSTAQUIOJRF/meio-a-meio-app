-- Categorias padrão. O nome guardado é uma chave estável (groceries, home...) que o app traduz;
-- um nome fora dessa lista (categoria personalizada, no futuro) aparece como está.
create or replace function public._seed_categories(p_group uuid) returns void
language sql security definer set search_path = public as $$
  insert into categories(group_id, name)
  select p_group, k from unnest(array['groceries','home','transport','food','leisure','health','travel','other']) k
  on conflict (group_id, name) do nothing
$$;
revoke all on function public._seed_categories(uuid) from public, anon, authenticated;

create or replace function public.create_group(p_name text, p_base_currency text, p_my_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare u uuid := public._uid(); g uuid;
begin
  insert into groups(name, base_currency, created_by) values (p_name, upper(p_base_currency), u) returning id into g;
  insert into group_members(group_id, user_id, display_name, role) values (g, u, p_my_name, 'owner');
  perform public._seed_categories(g);
  return g;
end $$;

-- Grupos que já existem também ganham as categorias.
select public._seed_categories(id) from public.groups;
