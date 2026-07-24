-- ============================================================
-- Marca Aí — schema completo (rode no SQL Editor do Supabase)
-- Tudo com RLS + GRANT explícito. Roles ficam em user_roles
-- (nunca no perfil) e são checadas via has_role() SECURITY DEFINER.
-- ============================================================

-- ── Enums ───────────────────────────────────────────────────
create type public.app_role as enum ('admin', 'user');
create type public.tipo_lancamento as enum ('ganho', 'despesa');
create type public.status_assinatura as enum ('trial', 'ativa', 'atrasada', 'cancelada');

-- ── Tabelas ─────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text,
  email text,
  whatsapp text unique, -- só dígitos com DDI, ex.: 5511999998888
  trial_ends_at timestamptz not null default now() + interval '7 days',
  criado_em timestamptz not null default now()
);

create table public.user_roles (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

create table public.assinaturas (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status public.status_assinatura not null default 'trial',
  kiwify_order_id text,
  kiwify_subscription_id text,
  valida_ate timestamptz,
  atualizado_em timestamptz not null default now()
);

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo public.tipo_lancamento not null,
  valor numeric(12,2) not null check (valor > 0),
  categoria text not null,
  descricao text,
  data date not null default current_date,
  origem text not null default 'painel', -- 'painel' | 'whatsapp'
  criado_em timestamptz not null default now()
);
create index lancamentos_user_data_idx on public.lancamentos (user_id, data desc);

create table public.contas_fixas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nome text not null,
  valor numeric(12,2) not null check (valor > 0),
  dia_vencimento int not null check (dia_vencimento between 1 and 31),
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

create table public.contas_pagamentos (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.contas_fixas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  competencia date not null, -- sempre dia 1 do mês de referência
  pago_em timestamptz not null default now(),
  unique (conta_id, competencia)
);

create table public.metas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mes date not null, -- sempre dia 1 do mês
  valor numeric(12,2) not null check (valor > 0),
  unique (user_id, mes)
);

create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null,
  corpo text,
  lida boolean not null default false,
  criada_em timestamptz not null default now()
);
create index notificacoes_user_idx on public.notificacoes (user_id, criada_em desc);

create table public.kiwify_events (
  id bigint generated always as identity primary key,
  payload jsonb not null,
  recebido_em timestamptz not null default now()
);

create table public.whatsapp_mensagens (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  numero text not null,
  direcao text not null check (direcao in ('recebida', 'enviada')),
  conteudo text not null,
  criada_em timestamptz not null default now()
);
create index whatsapp_mensagens_numero_idx on public.whatsapp_mensagens (numero, criada_em desc);

-- ── has_role (SECURITY DEFINER — nunca cheque role no client) ─
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
$$;

-- ── Trigger de novo usuário: perfil + role + assinatura trial ─
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nome, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', ''), new.email);

  insert into public.user_roles (user_id, role) values (new.id, 'user');

  insert into public.assinaturas (user_id, status) values (new.id, 'trial');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── RLS ─────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.assinaturas enable row level security;
alter table public.lancamentos enable row level security;
alter table public.contas_fixas enable row level security;
alter table public.contas_pagamentos enable row level security;
alter table public.metas enable row level security;
alter table public.notificacoes enable row level security;
alter table public.kiwify_events enable row level security;
alter table public.whatsapp_mensagens enable row level security;

-- profiles: dono lê/edita; admin lê tudo
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- user_roles: usuário vê as próprias roles; admin vê todas. Escrita só via service_role.
create policy "user_roles_select_own" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));

-- assinaturas: dono e admin leem. Escrita só via service_role (webhook/admin).
create policy "assinaturas_select_own" on public.assinaturas
  for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));

-- lancamentos: CRUD do dono; admin lê
create policy "lancamentos_select_own" on public.lancamentos
  for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));
create policy "lancamentos_insert_own" on public.lancamentos
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "lancamentos_update_own" on public.lancamentos
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "lancamentos_delete_own" on public.lancamentos
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- contas_fixas: CRUD do dono
create policy "contas_fixas_select_own" on public.contas_fixas
  for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));
create policy "contas_fixas_insert_own" on public.contas_fixas
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "contas_fixas_update_own" on public.contas_fixas
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "contas_fixas_delete_own" on public.contas_fixas
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- contas_pagamentos: CRUD do dono
create policy "contas_pagamentos_select_own" on public.contas_pagamentos
  for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));
create policy "contas_pagamentos_insert_own" on public.contas_pagamentos
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "contas_pagamentos_delete_own" on public.contas_pagamentos
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- metas: CRUD do dono
create policy "metas_select_own" on public.metas
  for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));
create policy "metas_insert_own" on public.metas
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "metas_update_own" on public.metas
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "metas_delete_own" on public.metas
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- notificacoes: dono lê/marca como lida
create policy "notificacoes_select_own" on public.notificacoes
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "notificacoes_update_own" on public.notificacoes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- kiwify_events / whatsapp_mensagens: só admin lê; escrita via service_role
create policy "kiwify_events_admin_select" on public.kiwify_events
  for select to authenticated
  using (public.has_role((select auth.uid()), 'admin'));
create policy "whatsapp_mensagens_admin_select" on public.whatsapp_mensagens
  for select to authenticated
  using (public.has_role((select auth.uid()), 'admin'));

-- ── GRANTs explícitos ───────────────────────────────────────
grant usage on schema public to authenticated, service_role;

grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.assinaturas to authenticated;
grant select, insert, update, delete on public.lancamentos to authenticated;
grant select, insert, update, delete on public.contas_fixas to authenticated;
grant select, insert, delete on public.contas_pagamentos to authenticated;
grant select, insert, update, delete on public.metas to authenticated;
grant select, update on public.notificacoes to authenticated;
grant select on public.kiwify_events to authenticated;
grant select on public.whatsapp_mensagens to authenticated;

grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- ── Primeiro admin (troque o e-mail e rode depois de se cadastrar) ─
-- insert into public.user_roles (user_id, role)
-- select id, 'admin' from auth.users where email = 'cicerobispofelix@gmail.com'
-- on conflict do nothing;
