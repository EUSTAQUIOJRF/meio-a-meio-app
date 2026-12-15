-- Meio a Meio (produto) — esquema inicial.
-- Dinheiro: sempre centavos inteiros (bigint). Moeda principal do grupo = "base".
-- Escritas passam por funções (RPC) que validam plano, limite diário e permissões.

create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  timezone     text not null default 'America/Sao_Paulo',
  locale       text not null default 'pt-BR' check (locale in ('pt-BR','en')),
  created_at   timestamptz not null default now()
);

create table public.groups (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 80),
  base_currency text not null check (base_currency ~ '^[A-Z]{3}$'),
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now()
);

-- Membro pode ser um usuário ou um "convidado sem conta" (user_id nulo).
-- seq define a ordem de entrada: é ela que decide quem recebe o centavo que sobra.
create table public.group_members (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.groups(id) on delete cascade,
  user_id      uuid references public.profiles(id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 60),
  role         text not null default 'member' check (role in ('owner','member')),
  seq          bigint generated always as identity,
  created_at   timestamptz not null default now()
);
create unique index group_members_one_per_user on public.group_members(group_id, user_id) where user_id is not null;
create index group_members_user on public.group_members(user_id);

create table public.categories (
  id       uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 40),
  emoji    text,
  unique (group_id, name)
);

create table public.expenses (
  id                uuid primary key default gen_random_uuid(),
  group_id          uuid not null references public.groups(id) on delete cascade,
  created_by        uuid references public.profiles(id) on delete set null,
  paid_by           uuid not null references public.group_members(id),
  description       text not null check (char_length(description) between 1 and 200),
  amount_minor      bigint not null check (amount_minor > 0),
  currency          text not null check (currency ~ '^[A-Z]{3}$'),
  rate              numeric(20,10) not null check (rate > 0),
  amount_base_minor bigint not null check (amount_base_minor > 0),
  spent_on          date not null,
  category_id       uuid references public.categories(id) on delete set null,
  notes             text not null default '',
  series_id         uuid,
  series_index      int,
  series_total      int,
  version           int not null default 1,
  deleted_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index expenses_group_date on public.expenses(group_id, spent_on) where deleted_at is null;

create table public.expense_shares (
  expense_id       uuid not null references public.expenses(id) on delete cascade,
  member_id        uuid not null references public.group_members(id),
  share_base_minor bigint not null check (share_base_minor >= 0),
  primary key (expense_id, member_id)
);

create table public.settlements (
  id                uuid primary key default gen_random_uuid(),
  group_id          uuid not null references public.groups(id) on delete cascade,
  created_by        uuid references public.profiles(id) on delete set null,
  from_member       uuid not null references public.group_members(id),
  to_member         uuid not null references public.group_members(id),
  amount_minor      bigint not null check (amount_minor > 0),
  currency          text not null check (currency ~ '^[A-Z]{3}$'),
  rate              numeric(20,10) not null check (rate > 0),
  amount_base_minor bigint not null check (amount_base_minor > 0),
  settled_on        date not null,
  deleted_at        timestamptz,
  created_at        timestamptz not null default now(),
  check (from_member <> to_member)
);

-- Plano do usuário. Só o servidor escreve (webhook das lojas, com chave de serviço).
create table public.entitlements (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  plan       text not null default 'free' check (plan in ('free','premium')),
  expires_at timestamptz,
  source     text,
  updated_at timestamptz not null default now()
);

-- Contador do limite grátis: lançamentos criados por usuário e por dia (no fuso do usuário).
create table public.usage_daily (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);

-- Cria perfil e plano grátis quando alguém se cadastra.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id) values (new.id);
  insert into public.entitlements(user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
