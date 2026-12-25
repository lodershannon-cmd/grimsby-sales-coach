-- Grimsby Sales Coach — staff access list controlled by the Dealer Principal.
-- Only emails on this list, switched on, can sign in. The owner email(s) in the
-- ALLOWED_EMAILS env var always get in, so the Dealer Principal can never lock
-- himself out.

create table if not exists public.staff_access (
  email        text primary key check (email = lower(btrim(email)) and position('@' in email) > 1),
  label        text check (label is null or char_length(label) <= 60),
  active       boolean not null default true,
  is_admin     boolean not null default false,
  switched_by  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.staff_access enable row level security;

create or replace function public.is_access_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.staff_access
    where email = lower(coalesce(auth.jwt() ->> 'email', '')) and active and is_admin
  )
$$;

create or replace function public.has_staff_access()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.staff_access
    where email = lower(coalesce(auth.jwt() ->> 'email', '')) and active
  )
$$;

-- Used by the sign-in page before an email is sent, so people who are not
-- switched on never use up the sign-in email allowance.
create or replace function public.can_sign_in(p_email text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.staff_access
    where email = lower(btrim(coalesce(p_email, ''))) and active
  )
$$;

revoke all on function public.is_access_admin() from public, anon;
revoke all on function public.has_staff_access() from public, anon;
revoke all on function public.can_sign_in(text) from public;
grant execute on function public.is_access_admin() to authenticated;
grant execute on function public.has_staff_access() to authenticated;
grant execute on function public.can_sign_in(text) to anon, authenticated;

create policy staff_access_read on public.staff_access
  for select to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')) or public.is_access_admin());

create policy staff_access_admin_insert on public.staff_access
  for insert to authenticated
  with check (public.is_access_admin() and is_admin = false);

-- Admins cannot change their own row (no accidental self-lockout) and cannot
-- make anyone else an admin from the app.
create policy staff_access_admin_update on public.staff_access
  for update to authenticated
  using (public.is_access_admin() and email <> lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (public.is_access_admin() and is_admin = false);

create policy staff_access_admin_delete on public.staff_access
  for delete to authenticated
  using (public.is_access_admin() and email <> lower(coalesce(auth.jwt() ->> 'email', '')));

grant select, insert, update, delete on public.staff_access to authenticated;
revoke all on public.staff_access from anon;

create or replace function public.staff_access_touch()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.switched_by := lower(coalesce(auth.jwt() ->> 'email', new.switched_by));
  return new;
end $$;

drop trigger if exists staff_access_touch on public.staff_access;
create trigger staff_access_touch before insert or update on public.staff_access
  for each row execute function public.staff_access_touch();

insert into public.staff_access (email, label, active, is_admin)
values ('lodershannon@gmail.com', 'Shannon Loder (Dealer Principal)', true, true)
on conflict (email) do update set active = true, is_admin = true;
