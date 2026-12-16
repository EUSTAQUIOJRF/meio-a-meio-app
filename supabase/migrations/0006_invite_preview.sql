-- Prévia do convite: quem tem o código vê o nome do grupo e os convidados sem conta (para assumir o seu lugar).
-- Só funciona com código válido e não expirado; ninguém consegue listar grupos por aqui.
create function public.invite_preview(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare g uuid; gname text;
begin
  perform public._uid();
  select i.group_id, gr.name into g, gname
    from invites i join groups gr on gr.id = i.group_id
   where i.code = p_code and i.expires_at > now();
  if g is null then raise exception 'INVALID:invite' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'group_name', gname,
    'guests', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'display_name', m.display_name) order by m.seq)
                          from group_members m where m.group_id = g and m.user_id is null), '[]'::jsonb));
end $$;

revoke all on function public.invite_preview(text) from public, anon;
grant execute on function public.invite_preview(text) to authenticated;
