-- Grimsby Sales Coach — job titles come from the Dealer Principal's Team
-- access list, never from what a user picks for themselves.
--
-- Before this, onboarding let anyone choose "Sales Manager", and the
-- profiles_self_update policy let a user change their own role and
-- dealership, so a salesperson could make themselves a manager and see the
-- whole team. Now a trigger on profiles always sets role, job_title,
-- dealership and seat funding from staff_access, whatever the user sends.

-- 1. The one Grimsby dealership everyone belongs to.
insert into public.dealerships (name, region, show_staff_names)
select 'D. M. Keith Grimsby', 'Grimsby', true
where not exists (select 1 from public.dealerships where name = 'D. M. Keith Grimsby');

update public.dealerships set show_staff_names = true where name = 'D. M. Keith Grimsby';

-- 2. Job title on the access list, set by the Dealer Principal.
alter table public.staff_access
  add column if not exists job_title text not null default 'sales_executive'
  check (job_title in ('sales_executive', 'sales_manager', 'transaction_manager', 'dealer_principal'));

update public.staff_access set job_title = 'dealer_principal' where is_admin;

-- Only the Dealer Principal (is_admin) row may carry the dealer_principal title.
alter table public.staff_access drop constraint if exists staff_access_dp_is_admin;
alter table public.staff_access add constraint staff_access_dp_is_admin
  check (job_title <> 'dealer_principal' or is_admin);

-- 3. Force profile access fields from the list on every insert and update.
create or replace function public.profiles_apply_access()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_email text;
  v_job   text;
  v_dealer uuid;
begin
  select lower(u.email) into v_email from auth.users u where u.id = new.id;
  select sa.job_title into v_job
    from public.staff_access sa
    where sa.email = v_email and sa.active;
  select d.id into v_dealer from public.dealerships d where d.name = 'D. M. Keith Grimsby' limit 1;

  new.job_title := coalesce(v_job, 'sales_executive');
  new.role := case
    when v_job in ('sales_manager', 'transaction_manager', 'dealer_principal') then 'manager'::user_role
    else 'staff'::user_role
  end;
  new.dealership_id := v_dealer;
  -- Grimsby staff are dealer-funded seats, so their own managers see their names.
  new.seat_funding := 'dealer';
  return new;
end $$;

drop trigger if exists profiles_apply_access on public.profiles;
create trigger profiles_apply_access before insert or update on public.profiles
  for each row execute function public.profiles_apply_access();

-- 4. When the Dealer Principal changes the list, refresh that person's profile.
create or replace function public.staff_access_sync_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.profiles p set updated_at = now()
    from auth.users u
    where u.id = p.id and lower(u.email) = coalesce(new.email, old.email);
  return coalesce(new, old);
end $$;

drop trigger if exists staff_access_sync_profile on public.staff_access;
create trigger staff_access_sync_profile after insert or update or delete on public.staff_access
  for each row execute function public.staff_access_sync_profile();

-- 5. Bring existing profiles into line now.
update public.profiles set updated_at = now();
