-- ─────────────────────────────────────────────────────────────────────────────
-- 0007_trial_enforcement.sql
-- Adds trial enforcement columns to the profiles table.
--
-- subscription_status  — mirrors the subscription_status_enum; stored directly
--                        on the profile so we can gate without a join.
-- trial_ends_at        — timestamp set at onboarding completion. NULL = not
--                        yet started. When trialing AND trial_ends_at < now()
--                        the user is blocked until they upgrade.
--
-- Backfill: existing completed users receive 14 days from the time this
-- migration runs so pilot participants are not immediately cut off.
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_status subscription_status_enum NOT NULL DEFAULT 'trialing';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;

-- Backfill users who already completed onboarding (pilot / early users).
-- They get 14 days from now so they are not cut off on day one.
UPDATE public.profiles
SET trial_ends_at = now() + INTERVAL '14 days'
WHERE onboarding_complete = true
  AND trial_ends_at IS NULL;

-- Index so the expiry check in /api/coach is fast.
CREATE INDEX IF NOT EXISTS profiles_trial_ends_at_idx ON public.profiles (trial_ends_at);
