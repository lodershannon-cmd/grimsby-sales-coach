-- ─────────────────────────────────────────────────────────────────────────────
-- 0005_onboarding.sql
-- Adds onboarding fields to the profiles table so the onboarding wizard can
-- save role selection, dealership details, language preference, and manager rules.
--
-- Run in Supabase SQL editor or via `supabase db push`.
-- All columns are nullable so existing rows are not broken.
-- ─────────────────────────────────────────────────────────────────────────────

-- Job title as entered during onboarding (more granular than role).
-- Values: 'sales_executive' | 'sales_manager' | 'dealer_principal'
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS job_title TEXT;

-- Dealership details — typed by the user during onboarding.
-- We don't enforce a FK to a dealerships table during the pilot to keep it simple.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS dealership_name TEXT;

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS dealership_brand TEXT;

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS dealership_city TEXT;

-- Language preference. Default 'en'. Future: 'zu' (isiZulu), 'xh' (isiXhosa).
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en';

-- Manager-specific: any situations or topics the manager wants staff to always
-- escalate. Free text, stored and injected into coaching context for dealership-
-- scoped sessions. Optional — can be blank.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS manager_rules TEXT;

-- Flag set to true when the user has completed the onboarding wizard.
-- Used to decide whether to redirect new users to /onboard after sign-in.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS onboarding_complete BOOLEAN NOT NULL DEFAULT FALSE;
