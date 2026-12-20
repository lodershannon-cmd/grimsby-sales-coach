-- ─────────────────────────────────────────────────────────────────────────────
-- 0011_seat_funding_and_name_visibility.sql
--
-- Identity visibility, gated by who pays for the seat.
--
-- The rule (Shannon, 2026-05-20):
--   • If the SALESPERSON pays for their own subscription, they stay ANONYMOUS
--     to the dealer/manager. The tool carries no customer data, so a dealer
--     cannot stop a self-paying rep from using it — and cannot see who they are.
--   • If the DEALER pays for the team, names CAN be shown and it becomes a
--     management tool — but only if the dealer opts in. Default stays private.
--
-- This migration adds the two fields the rule needs. It changes NO behaviour on
-- its own — the gating only takes effect once the app reads these columns
-- (see lib/identityVisibility.ts).
--
-- At Grimsby every seat is provided by D. M. Keith. Whether managers see
-- salespeople's names is a decision for the Dealer Principal and group IT.
--
-- Idempotent: safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

-- Who funds this person's seat.
--   'self'   — legacy option: anonymous to the dealer (default)
--   'dealer' — the dealership pays for this seat  → dealer MAY see the name (if opted in)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS seat_funding text NOT NULL DEFAULT 'self';

DO $$ BEGIN
  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_seat_funding_chk CHECK (seat_funding IN ('self', 'dealer'));
EXCEPTION WHEN duplicate_object THEN null; END $$;

COMMENT ON COLUMN public.profiles.seat_funding IS
  'Who pays for this seat. self = rep pays, stays anonymous to the dealer (UK GDPR-safe default). dealer = dealership pays, name may be shown if the dealership opts in via dealerships.show_staff_names.';

-- Dealer-level opt-in. Even for dealer-funded seats, names stay hidden until the
-- dealer principal turns this on. Self-funded seats are NEVER shown, regardless.
ALTER TABLE public.dealerships
  ADD COLUMN IF NOT EXISTS show_staff_names boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.dealerships.show_staff_names IS
  'Dealer opt-in to see staff names on dealer-funded seats. false = anonymised (default). Has NO effect on self-funded seats, which stay anonymous to the dealer either way.';
