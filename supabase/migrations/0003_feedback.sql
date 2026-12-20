-- =====================================================================
-- Grimsby Sales Coach — Migration 0003: Coaching feedback table
--
-- Replaces the local JSONL file used by /api/feedback with a proper
-- database table. No user identifier is stored — only the role code,
-- category code, and whether the response was helpful or not.
--
-- Privacy notes:
--   - No user_id, no session_id, no IP address
--   - No scenario text, no AI response text
--   - Only: role, category, feedback_type, and timestamp
--   - Suitable for aggregate analysis only
--
-- Idempotent: uses IF NOT EXISTS / DO...EXCEPTION pattern
-- Requires: 0001_init.sql already applied
-- =====================================================================

-- ─────────────────────────────────────────────────────────────────────
-- 1. feedback_type enum
-- ─────────────────────────────────────────────────────────────────────

do $$ begin
  create type feedback_type as enum ('helpful', 'not_quite_right');
exception when duplicate_object then null; end $$;

-- ─────────────────────────────────────────────────────────────────────
-- 2. coaching_feedback table
-- ─────────────────────────────────────────────────────────────────────

create table if not exists public.coaching_feedback (
  id           uuid        primary key default uuid_generate_v4(),
  role         text        not null,         -- e.g. 'salesperson', 'manager'
  category     text        not null,         -- e.g. 'objection', 'complaint'
  feedback_type feedback_type not null,      -- 'helpful' or 'not_quite_right'
  created_at   timestamptz not null default now()
);

comment on table public.coaching_feedback is
  'Aggregate thumbs-up/down feedback. No user identifier or PII stored.';

-- Index for aggregate queries by category and feedback type
create index if not exists feedback_category_type_idx
  on public.coaching_feedback(category, feedback_type, created_at desc);

create index if not exists feedback_created_at_idx
  on public.coaching_feedback(created_at desc);

-- ─────────────────────────────────────────────────────────────────────
-- 3. Row Level Security
-- ─────────────────────────────────────────────────────────────────────
-- INSERT: allow anon and authenticated (feedback is public-ish)
-- SELECT: allow authenticated managers/admins only
-- No UPDATE or DELETE

alter table public.coaching_feedback enable row level security;

-- Anyone (including unauthenticated) can insert feedback
do $$ begin
  create policy "coaching_feedback_insert_anon"
    on public.coaching_feedback
    for insert
    to anon, authenticated
    with check (true);
exception when duplicate_object then null; end $$;

-- Only managers/admins can read aggregate feedback data
do $$ begin
  create policy "coaching_feedback_select_managers"
    on public.coaching_feedback
    for select
    to authenticated
    using (
      exists (
        select 1 from public.profiles
        where profiles.id = auth.uid()
          and profiles.role in ('manager', 'admin')
      )
    );
exception when duplicate_object then null; end $$;
