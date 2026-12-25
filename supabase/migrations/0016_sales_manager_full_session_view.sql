-- Grimsby Sales Coach — Shannon's ruling 25 Dec 2026: sales managers (and the
-- Dealer Principal) see every coaching session in full. Transaction Managers
-- keep the flagged-only view plus team scores.
--
-- Also fixes a gap: coaching sessions were saved without a dealership, so
-- managers could not see any of them, not even flagged ones. A trigger now
-- stamps the salesperson's dealership on every new session.

create or replace function public.coaching_sessions_fill_dealership()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.dealership_id is null then
    select p.dealership_id into new.dealership_id from public.profiles p where p.id = new.user_id;
  end if;
  return new;
end $$;

drop trigger if exists coaching_sessions_fill_dealership on public.coaching_sessions;
create trigger coaching_sessions_fill_dealership before insert on public.coaching_sessions
  for each row execute function public.coaching_sessions_fill_dealership();

-- Backfill any sessions already saved.
update public.coaching_sessions s set dealership_id = p.dealership_id
  from public.profiles p
  where s.user_id = p.id and s.dealership_id is null;

create or replace function public.can_see_all_sessions_of(target_dealership uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.dealership_id = target_dealership
      and p.job_title in ('sales_manager', 'dealer_principal')
  )
$$;

revoke all on function public.can_see_all_sessions_of(uuid) from public, anon;
grant execute on function public.can_see_all_sessions_of(uuid) to authenticated;

drop policy if exists coaching_sessions_self_select on public.coaching_sessions;
create policy coaching_sessions_self_select on public.coaching_sessions
  for select using (
    user_id = auth.uid()
    or public.can_see_all_sessions_of(dealership_id)
    or (flagged_for_manager and public.is_manager_of(dealership_id))
  );
