-- Exclusão de conta mais cuidadosa: ninguém fica com um grupo sem dono.
--  * grupo onde você é dono e há outra pessoa com conta: o membro mais antigo vira dono;
--  * grupo onde só você tem conta (os outros são convidados sem conta): o grupo é excluído junto;
--  * nos demais, você continua nas despesas como convidado (nome e saldo ficam).
create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._uid(); g record; nxt uuid;
begin
  for g in select group_id from group_members where user_id = u and role = 'owner' loop
    select id into nxt from group_members
     where group_id = g.group_id and user_id is not null and user_id <> u order by seq limit 1;
    if nxt is not null then
      update group_members set role = 'owner' where id = nxt;
    else
      delete from expenses where group_id = g.group_id;
      delete from settlements where group_id = g.group_id;
      delete from groups where id = g.group_id;
    end if;
  end loop;
  update group_members set role = 'member' where user_id = u;
  delete from auth.users where id = u;   -- apaga perfil, plano e contador em cascata; membros viram convidados
end $$;
