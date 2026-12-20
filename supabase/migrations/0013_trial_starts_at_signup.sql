-- 0013_trial_starts_at_signup.sql
--
-- Trial fix (7 Jul 2026): start the 14-day trial at SIGN-UP, not at onboarding
-- completion.
--
-- Before this migration, public.handle_new_user() created every profile with
-- trial_ends_at = NULL, and trial_ends_at was only set later, when the user
-- finished the onboarding wizard (app/api/onboard). Users who signed up but did
-- not finish onboarding sat with trialing + NULL forever: no trial countdown and
-- no trial banner (app/home shows the banner only when trial_ends_at is set).
-- Prospects promised "14 days free, no card" therefore never saw a running trial.
--
-- Fix: set trial_ends_at = now() + 14 days at profile creation. subscription_status
-- keeps its existing 'trialing' column default. hasAppAccess() already treats
-- trialing + NULL as active (lib/auth/session.ts), so this is additive, not a
-- behaviour reversal — it simply makes the trial bounded and visible from day one.

create or replace function public.handle_new_user()
  returns trigger
  language plpgsql
  security definer
  set search_path to 'public'
as $function$
begin
  insert into public.profiles (id, display_name, role, trial_ends_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    'staff',
    now() + interval '14 days'
  );
  return new;
end $function$;
