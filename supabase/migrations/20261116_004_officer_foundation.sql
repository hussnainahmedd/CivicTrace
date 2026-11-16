-- ============================================================
-- CivicTrace · Migration 004 · Officer foundation
-- Run this in: Supabase Dashboard -> SQL Editor -> New query
-- Purpose: everything the department side needs —
--   1. each officer profile carries a DEPARTMENT
--   2. officers can read + update complaints of THEIR department
--      only (admins can read everything); citizens are untouched
--   3. a STATUS HISTORY table that records every status change
--      automatically (trigger), whoever made it
--   4. a fix to migration 001's role guard: role changes made
--      from this SQL Editor (the postgres role) are administrator
--      actions and must be allowed, or no officer account can
--      ever be promoted.
-- ============================================================

-- ---------- 1. Department on profiles ----------
alter table public.profiles
  add column if not exists department text;

do $$ begin
  alter table public.profiles
    add constraint profiles_department_check
    check (department is null or department in (
      'Roads & Infrastructure', 'Electrical & Streetlight',
      'Waste Management', 'Water Supply', 'Drainage & Sewerage',
      'Parks & Environment', 'Traffic & Road Safety',
      'Building & Public Property', 'Sanitation & Public Facilities',
      'Telecommunications & Public Infrastructure'
    ));
exception when duplicate_object then null; end $$;

comment on column public.profiles.department is
  'The department an officer serves. Null for citizens; admins may leave it null (they see everything).';

-- ---------- Helpers: who is calling, read once per statement ----------
-- Security definer so policies on complaints can ask "what is the
-- caller's role / department?" without tripping profiles RLS.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_department()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select department from public.profiles where id = auth.uid();
$$;

-- ---------- 4 (early). Role changes from the SQL Editor are admin actions ----------
-- Migration 001 blocked role changes unless the caller's JWT role
-- was service_role — which also blocks the SQL Editor (postgres),
-- making officer promotion impossible. Postgres (SQL Editor) and
-- service_role are both administrator contexts; app users are not.
create or replace function public.prevent_role_self_change()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Only administrators can change user roles';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- 2. Officer + admin access to complaints ----------
drop policy if exists "Officers can read their department complaints" on public.complaints;
create policy "Officers can read their department complaints"
  on public.complaints for select to authenticated
  using (
    public.current_user_role() = 'officer'
    and department = public.current_user_department()
  );

drop policy if exists "Officers can update their department complaints" on public.complaints;
create policy "Officers can update their department complaints"
  on public.complaints for update to authenticated
  using (
    public.current_user_role() = 'officer'
    and department = public.current_user_department()
  )
  with check (
    public.current_user_role() = 'officer'
    and department = public.current_user_department()
  );

drop policy if exists "Admins can read all complaints" on public.complaints;
create policy "Admins can read all complaints"
  on public.complaints for select to authenticated
  using (public.current_user_role() = 'admin');

-- ---------- 3. Status history ----------
create table if not exists public.complaint_status_history (
  id           uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints (id) on delete cascade,
  from_status  public.complaint_status,
  to_status    public.complaint_status not null,
  changed_by   uuid references auth.users (id) on delete set null,
  note         text,
  created_at   timestamptz not null default now()
);

comment on table public.complaint_status_history is
  'One row per status change, written by trigger. The audit trail behind the public timeline.';

create index if not exists complaint_status_history_complaint_idx
  on public.complaint_status_history (complaint_id, created_at);

-- Written by trigger only (security definer), so no client can
-- forge or edit history.
create or replace function public.log_complaint_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.complaint_status_history
      (complaint_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, coalesce(auth.uid(), new.user_id));
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.complaint_status_history
      (complaint_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists complaints_log_status_insert on public.complaints;
create trigger complaints_log_status_insert
  after insert on public.complaints
  for each row execute function public.log_complaint_status_change();

drop trigger if exists complaints_log_status_update on public.complaints;
create trigger complaints_log_status_update
  after update of status on public.complaints
  for each row execute function public.log_complaint_status_change();

-- Who may READ history: the citizen who owns the complaint, an
-- officer of its department, or an admin. Nobody writes it by hand.
alter table public.complaint_status_history enable row level security;

drop policy if exists "History follows the complaint visibility" on public.complaint_status_history;
create policy "History follows the complaint visibility"
  on public.complaint_status_history for select to authenticated
  using (
    exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and (
          c.user_id = auth.uid()
          or (public.current_user_role() = 'officer'
              and c.department = public.current_user_department())
          or public.current_user_role() = 'admin'
        )
    )
  );

revoke all on table public.complaint_status_history from anon;
grant select on table public.complaint_status_history to authenticated;

-- ---------- Verification (read-only — safe to run) ----------
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles'
  and column_name = 'department';

select policyname, cmd
from pg_policies
where schemaname = 'public' and tablename = 'complaints'
order by policyname;

select policyname, cmd
from pg_policies
where schemaname = 'public' and tablename = 'complaint_status_history';

-- ============================================================
-- OPTIONAL — make a test officer (run separately, after 004):
-- Sign up a SECOND account in the app first (any other email),
-- then promote it here. Keep your own account a citizen.
--
-- update public.profiles
-- set role = 'officer', department = 'Roads & Infrastructure'
-- where email = 'the-other-email@example.com';
-- ============================================================
