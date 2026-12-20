-- Grimsby Sales Coach — align lost_lead_audits columns with the audit API
-- Created: 2026-05-20
-- The /api/lead-save/[id]/audit route writes q2_could_have_saved,
-- q3_advice_used, q4_manager_involved — but the original 0002 migration
-- created q2_advice_applied, q3_manager_involved, q4_what_would_help.
-- Add the columns the route actually uses. Safe/additive; the old columns
-- are left in place (harmless, unused).

alter table public.lost_lead_audits
  add column if not exists q2_could_have_saved text,
  add column if not exists q3_advice_used text,
  add column if not exists q4_manager_involved text;
