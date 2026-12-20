-- Grimsby Sales Coach — Lead Intelligence migration
-- Created: 2026-05-16
-- Adds: lead_save_records, lost_lead_audits, coaching_priority_scores,
--       notifications, pg_cron follow-up clock
-- Idempotent: uses IF NOT EXISTS / CREATE OR REPLACE / DO...EXCEPTION
-- Requires: 0001_init.sql already applied (coaching_sessions, profiles, dealerships exist)

-- =====================================================================
-- 1. Extensions (pg_cron for follow-up clock)
-- =====================================================================

-- pg_cron must be enabled in Supabase project settings.
-- Go to: Supabase Dashboard → Database → Extensions → enable pg_cron
-- If not enabled, the cron job section at the bottom will fail silently.
create extension if not exists pg_cron schema extensions;

-- =====================================================================
-- 2. Enums
-- =====================================================================

do $$ begin
  create type lead_outcome as enum (
    'won',
    'lost',
    'still_active',
    'ghosted',
    'follow_up_scheduled',
    'referred_to_manager'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type support_level as enum ('low', 'medium', 'high');
exception when duplicate_object then null; end $$;

do $$ begin
  create type notification_type as enum (
    'follow_up_overdue_24h',
    'follow_up_overdue_48h',
    'manager_intervention_required',
    'approval_pending'
  );
exception when duplicate_object then null; end $$;

-- =====================================================================
-- 3. lead_save_records
-- =====================================================================
-- Lightweight coaching evidence trail. Completable in under 30 seconds.
-- NOT a CRM record. No customer PII. Uses internal_ref (CRM lead ID,
-- enquiry number, or stock number) as the only reference.

create table if not exists public.lead_save_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  dealership_id uuid references public.dealerships(id) on delete set null,
  session_id uuid references public.coaching_sessions(id) on delete set null,

  -- Internal reference — CRM lead ID / enquiry no. / stock no. — NOT registration, NOT VIN
  internal_ref text,
  -- Vehicle interest anonymised — "new Polo GTI", "used Hilux" — never registration or VIN
  vehicle_interest text,
  -- Situation category (mirrors coaching_sessions workflow)
  situation_category text,

  -- Outcome — captured after coaching response
  outcome lead_outcome,
  -- When the staff member must follow up next
  next_action_date date,
  -- Short anonymised note — no names, no PII
  notes text,

  -- Flags
  advice_used boolean,               -- did the staff member apply the coach advice?
  escalated_to_manager boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.lead_save_records is
  'Lightweight coaching evidence trail per session. No customer PII. '
  'Uses internal_ref (CRM lead ID) only. Completable in under 30 seconds.';

create index if not exists lsr_user_created_idx
  on public.lead_save_records(user_id, created_at desc);
create index if not exists lsr_dealership_outcome_idx
  on public.lead_save_records(dealership_id, outcome, created_at desc);
create index if not exists lsr_next_action_idx
  on public.lead_save_records(next_action_date, outcome)
  where outcome in ('still_active', 'ghosted', 'follow_up_scheduled');

-- =====================================================================
-- 4. lost_lead_audits
-- =====================================================================
-- 5-question structured audit when outcome = 'lost'.
-- Helps the manager understand why leads are being lost without
-- asking staff to blame themselves or the customer.

create table if not exists public.lost_lead_audits (
  id uuid primary key default uuid_generate_v4(),
  lead_save_record_id uuid not null
    references public.lead_save_records(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  dealership_id uuid references public.dealerships(id) on delete set null,

  -- 5 structured questions — all answers are categorised, not free text
  -- to prevent personal data entry via audit responses
  q1_main_reason text,         -- "Price / Finance / Went elsewhere / Timing / Product not right / Unknown"
  q2_advice_applied text,      -- "Yes, fully / Partially / No / Not relevant"
  q3_manager_involved text,    -- "Yes, before response / Yes, after / No, handled alone / No, not needed"
  q4_what_would_help text,     -- "Better pricing authority / Finance options / Manager support / Product knowledge / Other"
  q5_follow_up_planned text,   -- "Yes, date set / Yes, WhatsApp / No / Customer declined"

  -- Optional: one anonymised free-text note (max 300 chars) about what happened
  -- Staff must be reminded: no customer names, no registration, no VIN
  private_note text check (char_length(private_note) <= 300),

  created_at timestamptz not null default now()
);

comment on table public.lost_lead_audits is
  'Structured 5-question post-loss audit. Categorised answers prevent PII entry. '
  'Helps managers understand loss patterns without shaming staff.';

create index if not exists lla_dealership_idx
  on public.lost_lead_audits(dealership_id, created_at desc);

-- =====================================================================
-- 5. coaching_priority_scores
-- =====================================================================
-- Recalculated daily per user per dealership.
-- Score: 0–3 = Low, 4–7 = Medium, 8+ = High support required.
-- Language rule: NEVER store or display "weak", "poor", "bad", "failing".

create table if not exists public.coaching_priority_scores (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  dealership_id uuid not null references public.dealerships(id) on delete cascade,

  score integer not null default 0 check (score >= 0),
  level support_level not null default 'low',

  -- Score breakdown for manager transparency (never shown to staff)
  score_lost_leads integer not null default 0,
  score_repeated_category integer not null default 0,
  score_ghosted_leads integer not null default 0,
  score_overdue_followups integer not null default 0,
  score_advice_not_used integer not null default 0,
  score_manager_flags integer not null default 0,
  score_unresolved_records integer not null default 0,
  score_low_usage_high_loss integer not null default 0,

  -- What the manager should focus on (auto-generated text, no PII)
  recommended_action text,
  intervention_required boolean not null default false,

  calculated_at timestamptz not null default now(),

  -- One score row per user per dealership — upserted daily
  unique (user_id, dealership_id)
);

comment on table public.coaching_priority_scores is
  'Daily-recalculated coaching support score per staff member. '
  'Score labels: Low / Medium / High support required. '
  'Never use: weak, poor, bad, failing.';

create index if not exists cps_dealership_level_idx
  on public.coaching_priority_scores(dealership_id, level, calculated_at desc);
create index if not exists cps_intervention_idx
  on public.coaching_priority_scores(dealership_id, intervention_required)
  where intervention_required = true;

-- =====================================================================
-- 6. notifications
-- =====================================================================
-- Follow-up clock alerts and manager intervention triggers.
-- 24h overdue → notify salesperson
-- 48h overdue → notify manager

create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  dealership_id uuid references public.dealerships(id) on delete set null,
  lead_save_record_id uuid references public.lead_save_records(id) on delete set null,

  notification_type notification_type not null,
  title text not null,
  body text not null,

  read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.notifications is
  'Follow-up clock alerts and manager intervention triggers. '
  'No customer PII in title or body — reference internal_ref only.';

create index if not exists notif_recipient_unread_idx
  on public.notifications(recipient_user_id, read, created_at desc);
create index if not exists notif_dealership_idx
  on public.notifications(dealership_id, created_at desc);

-- =====================================================================
-- 7. updated_at triggers for new tables
-- =====================================================================
-- Reuses the set_updated_at() function from 0001_init.sql

do $$ begin
  create trigger trg_lead_save_records_updated_at
    before update on public.lead_save_records
    for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;

-- =====================================================================
-- 8. Row-Level Security for new tables
-- =====================================================================

alter table public.lead_save_records      enable row level security;
alter table public.lost_lead_audits       enable row level security;
alter table public.coaching_priority_scores enable row level security;
alter table public.notifications          enable row level security;

-- ---- lead_save_records ----
-- Staff can read/insert/update their own records.
-- Manager can read all records for their dealership.
drop policy if exists lsr_staff_own on public.lead_save_records;
create policy lsr_staff_own on public.lead_save_records
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists lsr_manager_dealership_select on public.lead_save_records;
create policy lsr_manager_dealership_select on public.lead_save_records
  for select
  using (
    dealership_id is not null
    and public.is_manager_of(dealership_id)
  );

-- ---- lost_lead_audits ----
-- Staff can insert/read their own audits.
-- Manager can read all audits for their dealership.
drop policy if exists lla_staff_own on public.lost_lead_audits;
create policy lla_staff_own on public.lost_lead_audits
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists lla_manager_select on public.lost_lead_audits;
create policy lla_manager_select on public.lost_lead_audits
  for select
  using (
    dealership_id is not null
    and public.is_manager_of(dealership_id)
  );

-- ---- coaching_priority_scores ----
-- Staff cannot read their own score (manager-only view — prevents gaming).
-- Manager reads all scores for their dealership.
drop policy if exists cps_manager_all on public.coaching_priority_scores;
create policy cps_manager_all on public.coaching_priority_scores
  for all
  using (public.is_manager_of(dealership_id))
  with check (public.is_manager_of(dealership_id));

-- Service role inserts/updates scores (cron job runs as service role).

-- ---- notifications ----
-- Recipient reads their own notifications.
-- Manager reads notifications sent to dealership members.
drop policy if exists notif_recipient_own on public.notifications;
create policy notif_recipient_own on public.notifications
  for all
  using (recipient_user_id = auth.uid())
  with check (recipient_user_id = auth.uid());

-- =====================================================================
-- 9. Grants for new tables
-- =====================================================================

grant select, insert, update on public.lead_save_records to authenticated, service_role;
grant select, insert on public.lost_lead_audits to authenticated, service_role;
grant select on public.coaching_priority_scores to authenticated;
grant insert, update on public.coaching_priority_scores to service_role;
grant select, insert, update on public.notifications to authenticated, service_role;

-- =====================================================================
-- 10. Scoring calculation function
-- =====================================================================
-- Called by the pg_cron daily job and by the /api/dashboard/manager route.
-- Reads from existing coaching_sessions, manager_approval_queue, and
-- new lead_save_records. Upserts into coaching_priority_scores.

create or replace function public.recalculate_coaching_priority_score(
  p_user_id uuid,
  p_dealership_id uuid
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_score integer := 0;
  v_lost_leads integer;
  v_repeated_category integer;
  v_ghosted integer;
  v_overdue integer;
  v_advice_not_used integer;
  v_manager_flags integer;
  v_unresolved integer;
  v_sessions_30d integer;
  v_level support_level;
  v_recommended text;
  v_intervention boolean := false;

  v_s1 integer := 0;
  v_s2 integer := 0;
  v_s3 integer := 0;
  v_s4 integer := 0;
  v_s5 integer := 0;
  v_s6 integer := 0;
  v_s7 integer := 0;
  v_s8 integer := 0;
begin

  -- Input 1: Lost leads in last 30 days
  select count(*) into v_lost_leads
  from public.lead_save_records
  where user_id = p_user_id
    and dealership_id = p_dealership_id
    and outcome = 'lost'
    and created_at >= now() - interval '30 days';

  if v_lost_leads >= 6 then v_s1 := 4;
  elsif v_lost_leads >= 4 then v_s1 := 3;
  elsif v_lost_leads >= 3 then v_s1 := 2;
  elsif v_lost_leads >= 2 then v_s1 := 1;
  end if;

  -- Input 2: Same situation category repeated (≥2 same category = pattern)
  select coalesce(max(cat_count), 0) into v_repeated_category
  from (
    select situation_category, count(*) as cat_count
    from public.lead_save_records
    where user_id = p_user_id
      and dealership_id = p_dealership_id
      and created_at >= now() - interval '30 days'
      and situation_category is not null
    group by situation_category
  ) sub;

  if v_repeated_category >= 5 then v_s2 := 3;
  elsif v_repeated_category >= 3 then v_s2 := 2;
  elsif v_repeated_category >= 2 then v_s2 := 1;
  end if;

  -- Input 3: Ghosted leads (customer stopped responding)
  select count(*) into v_ghosted
  from public.lead_save_records
  where user_id = p_user_id
    and dealership_id = p_dealership_id
    and outcome = 'ghosted'
    and created_at >= now() - interval '30 days';

  if v_ghosted >= 4 then v_s3 := 3;
  elsif v_ghosted >= 3 then v_s3 := 2;
  elsif v_ghosted >= 2 then v_s3 := 1;
  end if;

  -- Input 4: Overdue follow-ups (next_action_date in the past, not yet resolved)
  select count(*) into v_overdue
  from public.lead_save_records
  where user_id = p_user_id
    and dealership_id = p_dealership_id
    and next_action_date < current_date
    and outcome in ('still_active', 'ghosted', 'follow_up_scheduled');

  if v_overdue >= 5 then v_s4 := 3;
  elsif v_overdue >= 3 then v_s4 := 2;
  elsif v_overdue >= 2 then v_s4 := 1;
  end if;

  -- Input 5: Advice not used (staff indicated they did not apply coaching)
  select count(*) into v_advice_not_used
  from public.lead_save_records
  where user_id = p_user_id
    and dealership_id = p_dealership_id
    and advice_used = false
    and created_at >= now() - interval '30 days';

  if v_advice_not_used >= 4 then v_s5 := 2;
  elsif v_advice_not_used >= 2 then v_s5 := 1;
  end if;

  -- Input 6: Manager approval flags triggered
  select count(*) into v_manager_flags
  from public.manager_approval_queue
  where user_id = p_user_id
    and dealership_id = p_dealership_id
    and created_at >= now() - interval '30 days';

  if v_manager_flags >= 5 then v_s6 := 3;
  elsif v_manager_flags >= 3 then v_s6 := 2;
  elsif v_manager_flags >= 1 then v_s6 := 1;
  end if;

  -- Input 7: Unresolved records (≥5 sessions with no outcome captured)
  select count(*) into v_unresolved
  from public.lead_save_records
  where user_id = p_user_id
    and dealership_id = p_dealership_id
    and outcome is null
    and created_at <= now() - interval '3 days'; -- give 3 days to close out

  if v_unresolved >= 5 then v_s7 := 2;
  end if;

  -- Input 8: Low usage + high loss (fewer than 3 coaching sessions but ≥2 lost leads)
  select count(*) into v_sessions_30d
  from public.coaching_sessions
  where user_id = p_user_id
    and dealership_id = p_dealership_id
    and created_at >= now() - interval '30 days';

  if v_sessions_30d < 3 and v_lost_leads >= 2 then v_s8 := 2; end if;

  -- Total score
  v_score := v_s1 + v_s2 + v_s3 + v_s4 + v_s5 + v_s6 + v_s7 + v_s8;

  -- Score to level mapping
  if v_score >= 8 then
    v_level := 'high';
    v_intervention := true;
  elsif v_score >= 4 then
    v_level := 'medium';
    v_intervention := false;
  else
    v_level := 'low';
    v_intervention := false;
  end if;

  -- Recommended action (plain English, no naming of staff member)
  -- Priority order: most impactful issue first
  if v_s1 >= 3 then
    v_recommended := 'Schedule a one-to-one review focused on deal structure and pricing conversations.';
  elsif v_s3 >= 2 then
    v_recommended := 'Review follow-up discipline and customer communication cadence.';
  elsif v_s4 >= 2 then
    v_recommended := 'Address overdue follow-ups — suggest daily CRM review routine.';
  elsif v_s2 >= 2 then
    v_recommended := 'Identify recurring situation type and build targeted coaching around it.';
  elsif v_s6 >= 2 then
    v_recommended := 'Review manager-flagged situations — may need additional guidance on commercial conversations.';
  else
    v_recommended := 'Monitor progress. Continue regular coaching check-ins.';
  end if;

  -- Upsert the score
  insert into public.coaching_priority_scores (
    user_id, dealership_id, score, level,
    score_lost_leads, score_repeated_category, score_ghosted_leads,
    score_overdue_followups, score_advice_not_used, score_manager_flags,
    score_unresolved_records, score_low_usage_high_loss,
    recommended_action, intervention_required, calculated_at
  ) values (
    p_user_id, p_dealership_id, v_score, v_level,
    v_s1, v_s2, v_s3, v_s4, v_s5, v_s6, v_s7, v_s8,
    v_recommended, v_intervention, now()
  )
  on conflict (user_id, dealership_id) do update set
    score = excluded.score,
    level = excluded.level,
    score_lost_leads = excluded.score_lost_leads,
    score_repeated_category = excluded.score_repeated_category,
    score_ghosted_leads = excluded.score_ghosted_leads,
    score_overdue_followups = excluded.score_overdue_followups,
    score_advice_not_used = excluded.score_advice_not_used,
    score_manager_flags = excluded.score_manager_flags,
    score_unresolved_records = excluded.score_unresolved_records,
    score_low_usage_high_loss = excluded.score_low_usage_high_loss,
    recommended_action = excluded.recommended_action,
    intervention_required = excluded.intervention_required,
    calculated_at = excluded.calculated_at;

end $$;

-- =====================================================================
-- 11. Follow-up Rescue Clock (pg_cron)
-- =====================================================================
-- Runs every hour. Checks for overdue follow-ups and sends notifications.
-- 24h overdue → notify salesperson
-- 48h overdue → notify salesperson's manager

-- Remove existing schedule if re-running migration
select cron.unschedule('grimsby-followup-clock') where exists (
  select 1 from cron.job where jobname = 'grimsby-followup-clock'
);

select cron.schedule(
  'grimsby-followup-clock',       -- job name
  '0 * * * *',                   -- every hour at :00
  $$
  do $inner$
  declare
    rec record;
    v_manager_id uuid;
  begin
    -- Loop over all overdue records (active/ghosted/follow_up_scheduled)
    for rec in
      select
        lsr.id as lsr_id,
        lsr.user_id,
        lsr.dealership_id,
        lsr.next_action_date,
        lsr.internal_ref,
        p.dealership_id as staff_dealership_id
      from public.lead_save_records lsr
      join public.profiles p on p.id = lsr.user_id
      where lsr.next_action_date < current_date
        and lsr.outcome in ('still_active', 'ghosted', 'follow_up_scheduled')
        and lsr.dealership_id is not null
    loop
      -- 24-hour alert to salesperson (if not already sent today)
      if not exists (
        select 1 from public.notifications
        where lead_save_record_id = rec.lsr_id
          and recipient_user_id = rec.user_id
          and notification_type = 'follow_up_overdue_24h'
          and created_at >= current_date
      ) then
        insert into public.notifications (
          recipient_user_id, dealership_id, lead_save_record_id,
          notification_type, title, body
        ) values (
          rec.user_id,
          rec.dealership_id,
          rec.lsr_id,
          'follow_up_overdue_24h',
          'Follow-up overdue',
          'A lead follow-up is overdue. Tap to view and update.'
        );
      end if;

      -- 48-hour alert to manager
      if (current_date - rec.next_action_date) >= 2 then
        select manager_user_id into v_manager_id
        from public.dealerships
        where id = rec.dealership_id;

        if v_manager_id is not null and not exists (
          select 1 from public.notifications
          where lead_save_record_id = rec.lsr_id
            and recipient_user_id = v_manager_id
            and notification_type = 'follow_up_overdue_48h'
            and created_at >= current_date - interval '1 day'
        ) then
          insert into public.notifications (
            recipient_user_id, dealership_id, lead_save_record_id,
            notification_type, title, body
          ) values (
            v_manager_id,
            rec.dealership_id,
            rec.lsr_id,
            'follow_up_overdue_48h',
            'Team follow-up overdue — manager review required',
            'A salesperson has an overdue lead follow-up requiring your attention.'
          );
        end if;
      end if;
    end loop;
  end $inner$;
  $$
);

-- =====================================================================
-- 12. Daily scoring recalculation (pg_cron)
-- =====================================================================
-- Runs every day at 02:00 SAST (UTC+2, so 00:00 UTC).
-- Recalculates coaching priority scores for all active dealership staff.

select cron.unschedule('grimsby-score-recalc') where exists (
  select 1 from cron.job where jobname = 'grimsby-score-recalc'
);

select cron.schedule(
  'grimsby-score-recalc',
  '0 0 * * *',   -- daily at 00:00 UTC (02:00 SAST)
  $$
  do $inner$
  declare
    rec record;
  begin
    -- Recalculate scores for all staff who have a dealership and at least one
    -- coaching session or lead save record in the last 60 days.
    for rec in
      select distinct p.id as user_id, p.dealership_id
      from public.profiles p
      where p.dealership_id is not null
        and p.role = 'staff'
        and exists (
          select 1 from public.coaching_sessions cs
          where cs.user_id = p.id
            and cs.dealership_id = p.dealership_id
            and cs.created_at >= now() - interval '60 days'
        )
    loop
      perform public.recalculate_coaching_priority_score(rec.user_id, rec.dealership_id);
    end loop;
  end $inner$;
  $$
);

-- =====================================================================
-- 13. Verification query
-- =====================================================================
-- Run this after applying the migration to confirm everything is in place.
--
-- select table_name, row_security_active
-- from information_schema.tables
-- where table_schema = 'public'
--   and table_name in (
--     'lead_save_records', 'lost_lead_audits',
--     'coaching_priority_scores', 'notifications'
--   )
-- order by table_name;
--
-- Expected: all 4 tables with row_security_active = true
