-- Grimsby Sales Coach — Initial database migration
-- Created: 2026-05-14
-- Purpose: 10-table foundation for Weeks 2-6 (auth, coaching sessions, manager workflow, subscriptions, audit)
-- Idempotent: safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).
-- RLS: enabled on every table. Default deny; explicit policies grant access.

-- =====================================================================
-- 1. Extensions
-- =====================================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- =====================================================================
-- 2. Enums
-- =====================================================================

do $$ begin
  create type user_role as enum ('staff', 'manager', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type seat_status as enum ('free', 'active', 'cancelled', 'paused');
exception when duplicate_object then null; end $$;

do $$ begin
  create type workflow_type as enum (
    'follow_up', 'objection', 'complaint', 'habit',
    'sales_process', 'practice', 'check_wording', 'general'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type approval_status as enum ('pending', 'approved', 'rewrite', 'declined');
exception when duplicate_object then null; end $$;

do $$ begin
  create type approval_trigger as enum (
    'pricing', 'discount', 'finance', 'trade_in', 'warranty',
    'legal_threat', 'complaint', 'customer_pii', 'registration',
    'vin', 'credit', 'policy', 'delivery_promise', 'refund',
    'deposit', 'disciplinary'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type subscription_tier as enum ('free', 'solo', 'pro', 'manager');
exception when duplicate_object then null; end $$;

do $$ begin
  create type subscription_status_enum as enum (
    'trialing', 'active', 'past_due', 'cancelled', 'incomplete', 'paused'
  );
exception when duplicate_object then null; end $$;

-- =====================================================================
-- 3. Tables
-- =====================================================================

-- 3.1 dealerships
create table if not exists public.dealerships (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  region text,
  manager_user_id uuid references auth.users(id) on delete set null,
  subscription_status subscription_status_enum default 'trialing',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.dealerships is 'Optional dealership tenant. Only used in manager-attached mode.';

-- 3.2 profiles  (one row per auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role user_role not null default 'staff',
  dealership_id uuid references public.dealerships(id) on delete set null,
  seat_status seat_status not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Public profile per signed-in user. Mirrors auth.users 1:1.';
create index if not exists profiles_dealership_idx on public.profiles(dealership_id);

-- 3.3 coaching_sessions
create table if not exists public.coaching_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  dealership_id uuid references public.dealerships(id) on delete set null,
  workflow workflow_type not null default 'general',
  inputs jsonb not null default '{}'::jsonb,    -- REDACTED inputs only
  response jsonb not null default '{}'::jsonb,
  flagged_for_manager boolean not null default false,
  triggers approval_trigger[] not null default '{}',
  created_at timestamptz not null default now()
);
comment on table public.coaching_sessions is 'One row per coaching interaction. inputs/response are PII-redacted.';
create index if not exists coaching_sessions_user_idx on public.coaching_sessions(user_id, created_at desc);
create index if not exists coaching_sessions_dealership_flagged_idx
  on public.coaching_sessions(dealership_id, flagged_for_manager, created_at desc);

-- 3.4 saved_replies
create table if not exists public.saved_replies (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.coaching_sessions(id) on delete set null,
  label text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists saved_replies_user_idx on public.saved_replies(user_id, created_at desc);

-- 3.5 manager_templates
create table if not exists public.manager_templates (
  id uuid primary key default uuid_generate_v4(),
  dealership_id uuid not null references public.dealerships(id) on delete cascade,
  category text not null,
  title text not null,
  body text not null,
  approved_by_user_id uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists manager_templates_dealership_active_idx
  on public.manager_templates(dealership_id, active);

-- 3.6 manager_approval_queue
create table if not exists public.manager_approval_queue (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references public.coaching_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  dealership_id uuid not null references public.dealerships(id) on delete cascade,
  trigger approval_trigger not null,
  status approval_status not null default 'pending',
  manager_notes text,
  reviewed_by_user_id uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists approval_queue_dealership_status_idx
  on public.manager_approval_queue(dealership_id, status, created_at desc);

-- 3.7 dealership_rules
create table if not exists public.dealership_rules (
  id uuid primary key default uuid_generate_v4(),
  dealership_id uuid not null references public.dealerships(id) on delete cascade,
  rule_key text not null,
  rule_text text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists dealership_rules_unique_active
  on public.dealership_rules(dealership_id, rule_key) where active = true;

-- 3.8 usage_events  (privacy-safe analytics mirror)
create table if not exists public.usage_events (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  dealership_id uuid references public.dealerships(id) on delete set null,
  event_name text not null,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists usage_events_dealership_event_idx
  on public.usage_events(dealership_id, event_name, created_at desc);

-- 3.9 subscriptions  (Stripe mirror)
create table if not exists public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  dealership_id uuid references public.dealerships(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  tier subscription_tier not null default 'free',
  status subscription_status_enum not null default 'trialing',
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id is not null or dealership_id is not null)
);
create index if not exists subscriptions_user_idx on public.subscriptions(user_id);
create index if not exists subscriptions_dealership_idx on public.subscriptions(dealership_id);

-- 3.10 audit_log
create table if not exists public.audit_log (
  id uuid primary key default uuid_generate_v4(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_actor_idx on public.audit_log(actor_user_id, created_at desc);
create index if not exists audit_log_entity_idx on public.audit_log(entity_type, entity_id);

-- =====================================================================
-- 4. updated_at trigger helper
-- =====================================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$ begin
  create trigger trg_dealerships_updated_at before update on public.dealerships
    for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;

do $$ begin
  create trigger trg_profiles_updated_at before update on public.profiles
    for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;

do $$ begin
  create trigger trg_manager_templates_updated_at before update on public.manager_templates
    for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;

do $$ begin
  create trigger trg_dealership_rules_updated_at before update on public.dealership_rules
    for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;

do $$ begin
  create trigger trg_subscriptions_updated_at before update on public.subscriptions
    for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;

-- =====================================================================
-- 5. Auto-create profile on signup
-- =====================================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)), 'staff');
  return new;
end $$;

do $$ begin
  create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();
exception when duplicate_object then null; end $$;

-- =====================================================================
-- 6. Helper: is_manager_of(dealership)
-- =====================================================================

create or replace function public.is_manager_of(target_dealership uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.dealership_id = target_dealership
      and p.role in ('manager', 'admin')
  );
$$;

-- =====================================================================
-- 7. Row-Level Security
-- =====================================================================

alter table public.dealerships              enable row level security;
alter table public.profiles                 enable row level security;
alter table public.coaching_sessions        enable row level security;
alter table public.saved_replies            enable row level security;
alter table public.manager_templates        enable row level security;
alter table public.manager_approval_queue   enable row level security;
alter table public.dealership_rules         enable row level security;
alter table public.usage_events             enable row level security;
alter table public.subscriptions            enable row level security;
alter table public.audit_log                enable row level security;

-- ---- profiles ----
drop policy if exists profiles_self_select on public.profiles;
create policy profiles_self_select on public.profiles for select
  using (id = auth.uid() or public.is_manager_of(dealership_id));

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- ---- dealerships ----
drop policy if exists dealerships_member_select on public.dealerships;
create policy dealerships_member_select on public.dealerships for select
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.dealership_id = dealerships.id)
  );

drop policy if exists dealerships_manager_update on public.dealerships;
create policy dealerships_manager_update on public.dealerships for update
  using (public.is_manager_of(id)) with check (public.is_manager_of(id));

-- ---- coaching_sessions ----
drop policy if exists coaching_sessions_self_select on public.coaching_sessions;
create policy coaching_sessions_self_select on public.coaching_sessions for select
  using (
    user_id = auth.uid()
    or (flagged_for_manager and public.is_manager_of(dealership_id))
  );

drop policy if exists coaching_sessions_self_insert on public.coaching_sessions;
create policy coaching_sessions_self_insert on public.coaching_sessions for insert
  with check (user_id = auth.uid());

-- ---- saved_replies ----
drop policy if exists saved_replies_self_all on public.saved_replies;
create policy saved_replies_self_all on public.saved_replies for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---- manager_templates ----
drop policy if exists manager_templates_dealership_select on public.manager_templates;
create policy manager_templates_dealership_select on public.manager_templates for select
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.dealership_id = manager_templates.dealership_id)
  );

drop policy if exists manager_templates_manager_write on public.manager_templates;
create policy manager_templates_manager_write on public.manager_templates for all
  using (public.is_manager_of(dealership_id)) with check (public.is_manager_of(dealership_id));

-- ---- manager_approval_queue ----
drop policy if exists approval_queue_manager_all on public.manager_approval_queue;
create policy approval_queue_manager_all on public.manager_approval_queue for all
  using (public.is_manager_of(dealership_id)) with check (public.is_manager_of(dealership_id));

drop policy if exists approval_queue_owner_insert on public.manager_approval_queue;
create policy approval_queue_owner_insert on public.manager_approval_queue for insert
  with check (user_id = auth.uid());

drop policy if exists approval_queue_owner_select on public.manager_approval_queue;
create policy approval_queue_owner_select on public.manager_approval_queue for select
  using (user_id = auth.uid());

-- ---- dealership_rules ----
drop policy if exists dealership_rules_member_select on public.dealership_rules;
create policy dealership_rules_member_select on public.dealership_rules for select
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.dealership_id = dealership_rules.dealership_id)
  );

drop policy if exists dealership_rules_manager_write on public.dealership_rules;
create policy dealership_rules_manager_write on public.dealership_rules for all
  using (public.is_manager_of(dealership_id)) with check (public.is_manager_of(dealership_id));

-- ---- usage_events ----
-- Service-role only writes. No read policy = nobody reads via anon/authenticated.

-- ---- subscriptions ----
drop policy if exists subscriptions_self_select on public.subscriptions;
create policy subscriptions_self_select on public.subscriptions for select
  using (
    user_id = auth.uid()
    or (dealership_id is not null and public.is_manager_of(dealership_id))
  );

-- ---- audit_log ----
-- Service-role only. No read policy = no anon/authenticated access.

-- =====================================================================
-- 8. Grants
-- =====================================================================

-- The Supabase 'authenticated' role uses RLS above to decide reads/writes.
-- The 'service_role' bypasses RLS and is used server-side from API routes.

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon;  -- anon still constrained by RLS deny-by-default

-- =====================================================================
-- 9. Done.
-- =====================================================================
-- After applying, verify with:
--   select table_name, row_security_active from information_schema.tables
--   where table_schema = 'public' order by table_name;
-- Every Grimsby Sales Coach table should show row_security_active = true.
