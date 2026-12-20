-- Grimsby Sales Coach — Deal Check (lost-deal process diagnostic) migration
-- Created: 2026-05-20
-- Adds: deal_check_diagnostics — the rep's opt-in process self-diagnostic,
--       offered AFTER the Lost Lead Audit. Stores only structured answers
--       and the AI diagnosis. NO customer PII. Open-text fact-find / SPEEDS
--       notes are PII-scanned and used transiently — never stored here.
-- Idempotent: IF NOT EXISTS / DO...EXCEPTION.
-- Requires: 0001_init.sql + 0002_lead_intelligence.sql
--           (lead_save_records, dealerships, is_manager_of, uuid_generate_v4).
-- ADD ONLY — does not modify any object from 0001 / 0002.

-- =====================================================================
-- 1. Enums
-- =====================================================================

do $$ begin
  create type deal_check_answer as enum ('yes', 'no', 'partly');
exception when duplicate_object then null; end $$;

-- The road-to-the-sale step that leaked most — powers skill-level
-- dashboard patterns ("team most often skips the test drive / the close").
do $$ begin
  create type deal_check_leak as enum (
    'meet_greet',
    'needs_analysis',   -- includes SPEEDS
    'decision_maker',
    'walk_around',
    'test_drive',
    'proposal',
    'objection',
    'closing',
    'next_step'
  );
exception when duplicate_object then null; end $$;

-- =====================================================================
-- 2. deal_check_diagnostics
-- =====================================================================

create table if not exists public.deal_check_diagnostics (
  id uuid primary key default uuid_generate_v4(),
  -- Links to the lost lead it diagnoses (same record the audit attaches to).
  lead_save_record_id uuid
    references public.lead_save_records(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  dealership_id uuid references public.dealerships(id) on delete set null,

  -- Self-check answers, one per road-to-the-sale step (yes / no / partly).
  step_meet_greet     deal_check_answer,
  step_needs_analysis deal_check_answer,   -- includes SPEEDS
  step_decision_maker deal_check_answer,
  step_walk_around    deal_check_answer,
  step_test_drive     deal_check_answer,
  step_proposal       deal_check_answer,
  step_objection      deal_check_answer,
  step_closing        deal_check_answer,
  step_next_step      deal_check_answer,

  -- Diagnosis output (AI-generated; no customer PII).
  primary_leak  deal_check_leak,   -- the #1 leak — drives skill-level patterns
  biggest_leaks text[],            -- 1-2 human-readable leaks
  what_probably_happened text,
  save_action text,                -- the save-the-deal move
  build_skill_area text,           -- HabitArea key the rep should work on

  created_at timestamptz not null default now()
);

comment on table public.deal_check_diagnostics is
  'Opt-in lost-deal process self-diagnostic offered after the Lost Lead Audit. '
  'Stores structured step answers + AI diagnosis only. No customer PII. '
  'Open-text fact-find/SPEEDS notes are PII-scanned and used transiently, never stored.';

create index if not exists dcd_user_created_idx
  on public.deal_check_diagnostics(user_id, created_at desc);
create index if not exists dcd_dealership_leak_idx
  on public.deal_check_diagnostics(dealership_id, primary_leak, created_at desc);

-- =====================================================================
-- 3. Row-Level Security
-- =====================================================================

alter table public.deal_check_diagnostics enable row level security;

-- Staff can read/insert their own diagnostics.
drop policy if exists dcd_staff_own on public.deal_check_diagnostics;
create policy dcd_staff_own on public.deal_check_diagnostics
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Managers can read all diagnostics for their dealership (aggregate patterns).
drop policy if exists dcd_manager_select on public.deal_check_diagnostics;
create policy dcd_manager_select on public.deal_check_diagnostics
  for select
  using (
    dealership_id is not null
    and public.is_manager_of(dealership_id)
  );

-- =====================================================================
-- 4. Grants
-- =====================================================================

grant select, insert on public.deal_check_diagnostics to authenticated, service_role;

-- =====================================================================
-- 5. Verification query
-- =====================================================================
-- select table_name, row_security_active
-- from information_schema.tables
-- where table_schema = 'public' and table_name = 'deal_check_diagnostics';
-- Expected: deal_check_diagnostics with row_security_active = true
