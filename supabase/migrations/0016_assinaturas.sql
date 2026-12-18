-- Assinaturas: o RevenueCat avisa (webhook) e a função abaixo atualiza o plano.
-- Só a chave de serviço (a Edge Function) pode chamar; o app nunca escreve em entitlements.
alter table public.entitlements add column if not exists rc_event_ms bigint;

create or replace function public.apply_rc_event(
  p_user uuid, p_active boolean, p_expires timestamptz, p_event_ms bigint, p_source text
) returns text
language plpgsql security definer set search_path = public as $$
declare cur bigint; found_row boolean;
begin
  select rc_event_ms, true into cur, found_row from entitlements where user_id = p_user for update;
  if not coalesce(found_row, false) then return 'unknown_user'; end if;
  -- ignora aviso mais antigo que o último aplicado (entrega fora de ordem)
  if cur is not null and p_event_ms < cur then return 'stale'; end if;
  update entitlements
     set plan = case when p_active then 'premium' else 'free' end,
         expires_at = p_expires,
         source = p_source,
         rc_event_ms = p_event_ms,
         updated_at = now()
   where user_id = p_user;
  return 'ok';
end $$;

revoke all on function public.apply_rc_event(uuid, boolean, timestamptz, bigint, text) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.apply_rc_event(uuid, boolean, timestamptz, bigint, text) to service_role;
  end if;
end $$;
