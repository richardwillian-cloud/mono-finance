-- =====================================================================
-- MONO Finance — schema do banco (Supabase / PostgreSQL)
--
-- COMO USAR: abra o painel do Supabase → SQL Editor → New query,
-- cole TODO este arquivo e clique em "Run". Execute em um projeto novo.
--
-- Garantias implementadas aqui (valem mesmo se alguém burlar o frontend):
--   • Row Level Security (RLS) em todas as tabelas: cada usuário só enxerga
--     e altera os próprios dados.
--   • Valores monetários em centavos inteiros (bigint) com limites.
--   • Validações via CHECK/UNIQUE/FOREIGN KEY e triggers.
--   • Lançamentos recorrentes sem duplicidade (UNIQUE recurring_id + date).
-- =====================================================================

-- ---------- Funções utilitárias ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Perfis ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  currency text not null default 'BRL'
    check (currency in ('BRL','USD','EUR','GBP','ARS','MXN','CAD','CHF')),
  initial_balance_cents bigint not null default 0
    check (initial_balance_cents between -99999999999 and 99999999999),
  monthly_budget_cents bigint
    check (monthly_budget_cents is null or monthly_budget_cents between 1 and 99999999999),
  budget_alert_percent smallint not null default 80
    check (budget_alert_percent between 50 and 100),
  default_payment_method text not null default 'pix'
    check (default_payment_method in ('dinheiro','pix','debito','credito','boleto','transferencia','outro')),
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- Categorias ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  type text not null check (type in ('income','expense')),
  color text not null default '#8995A8' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

-- Nome único por usuário e tipo (sem diferenciar maiúsculas/minúsculas)
create unique index if not exists categories_user_type_name_key
  on public.categories (user_id, type, lower(btrim(name)));

create or replace function public.categories_type_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type <> old.type then
    raise exception 'O tipo da categoria não pode ser alterado.' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists categories_type_immutable on public.categories;
create trigger categories_type_immutable before update on public.categories
  for each row execute function public.categories_type_immutable();

-- ---------- Regras recorrentes ----------
create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  description text not null check (char_length(btrim(description)) between 1 and 120),
  amount_cents bigint not null check (amount_cents between 1 and 99999999999),
  type text not null check (type in ('income','expense')),
  category_id uuid not null,
  payment_method text not null default 'pix'
    check (payment_method in ('dinheiro','pix','debito','credito','boleto','transferencia','outro')),
  status text not null default 'completed' check (status in ('completed','pending')),
  frequency text not null check (frequency in ('weekly','monthly','yearly')),
  start_date date not null,
  end_date date,
  generated_until date,
  active boolean not null default true,
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete restrict
);

drop trigger if exists recurring_rules_set_updated_at on public.recurring_rules;
create trigger recurring_rules_set_updated_at before update on public.recurring_rules
  for each row execute function public.set_updated_at();

-- ---------- Transações ----------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  description text not null check (char_length(btrim(description)) between 1 and 120),
  amount_cents bigint not null check (amount_cents between 1 and 99999999999),
  type text not null check (type in ('income','expense')),
  category_id uuid not null,
  payment_method text not null default 'pix'
    check (payment_method in ('dinheiro','pix','debito','credito','boleto','transferencia','outro')),
  status text not null default 'completed' check (status in ('completed','pending')),
  date date not null,
  notes text check (notes is null or char_length(notes) <= 500),
  recurring_id uuid references public.recurring_rules (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete restrict,
  -- impede gerar duas vezes a mesma ocorrência de uma regra recorrente
  -- (linhas sem recurring_id não são afetadas, pois NULL nunca conflita)
  constraint transactions_recurring_date_key unique (recurring_id, date)
);

create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);
create index if not exists transactions_user_category_idx on public.transactions (user_id, category_id);

drop trigger if exists transactions_set_updated_at on public.transactions;
create trigger transactions_set_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

-- ---------- Orçamentos (limite mensal por categoria de despesa) ----------
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id uuid not null,
  limit_cents bigint not null check (limit_cents between 1 and 99999999999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete cascade
);

drop trigger if exists budgets_set_updated_at on public.budgets;
create trigger budgets_set_updated_at before update on public.budgets
  for each row execute function public.set_updated_at();

-- ---------- Integridade: tipo da categoria x tipo do lançamento ----------
create or replace function public.enforce_category_type()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  cat_type text;
begin
  select c.type into cat_type
  from public.categories c
  where c.id = new.category_id and c.user_id = new.user_id;

  if cat_type is null then
    raise exception 'Categoria inválida.' using errcode = '23503';
  end if;

  if tg_table_name = 'budgets' then
    if cat_type <> 'expense' then
      raise exception 'Orçamentos só podem ser criados para categorias de despesa.' using errcode = '23514';
    end if;
  elsif cat_type <> new.type then
    raise exception 'O tipo da categoria não corresponde ao tipo da movimentação.' using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists transactions_enforce_category on public.transactions;
create trigger transactions_enforce_category before insert or update of category_id, type on public.transactions
  for each row execute function public.enforce_category_type();

drop trigger if exists recurring_rules_enforce_category on public.recurring_rules;
create trigger recurring_rules_enforce_category before insert or update of category_id, type on public.recurring_rules
  for each row execute function public.enforce_category_type();

drop trigger if exists budgets_enforce_category on public.budgets;
create trigger budgets_enforce_category before insert or update of category_id on public.budgets
  for each row execute function public.enforce_category_type();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- Perfis: o id do perfil é o próprio id do usuário
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Demais tabelas: coluna user_id
do $$
declare
  t text;
begin
  foreach t in array array['categories','recurring_rules','transactions','budgets'] loop
    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);

    execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t || '_delete_own', t);
  end loop;
end;
$$;

-- Usuários anônimos não têm acesso a nada
revoke all on public.profiles, public.categories, public.recurring_rules, public.transactions, public.budgets from anon;

-- ---------- Novo usuário: cria perfil e categorias padrão ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(coalesce(new.email, ''), '@', 1)), 80)
  )
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, type, color) values
    (new.id, 'Salário',          'income',  '#2ECC8F'),
    (new.id, 'Vendas',           'income',  '#3BC9DB'),
    (new.id, 'Serviços',         'income',  '#5B8DEF'),
    (new.id, 'Investimentos',    'income',  '#A78BFA'),
    (new.id, 'Outras receitas',  'income',  '#8995A8'),
    (new.id, 'Alimentação',      'expense', '#F59E0B'),
    (new.id, 'Moradia',          'expense', '#3478F6'),
    (new.id, 'Transporte',       'expense', '#22D3EE'),
    (new.id, 'Saúde',            'expense', '#F0596B'),
    (new.id, 'Lazer',            'expense', '#A78BFA'),
    (new.id, 'Assinaturas',      'expense', '#EC4899'),
    (new.id, 'Educação',         'expense', '#34D399'),
    (new.id, 'Compras',          'expense', '#FB923C'),
    (new.id, 'Outras despesas',  'expense', '#8995A8')
  on conflict do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Exclusão de conta (o próprio usuário apaga a si e todos os seus dados) ----------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;
  -- as demais tabelas são apagadas em cascata
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
