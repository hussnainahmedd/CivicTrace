-- ============================================================
-- CivicTrace · Migration 001 · Profiles (login page database)
-- Run this in: Supabase Dashboard -> SQL Editor -> New query
-- Purpose: one profile row per signed-in user, carrying the ROLE
-- that drives authorization (citizen / officer / admin).
-- Authentication itself lives in Supabase Auth (auth.users);
-- this table is the application's authorization data.
-- ============================================================

-- ---------- Roles ----------
do $$ begin
  create type public.user_role as enum ('citizen', 'officer', 'admin');
exception when duplicate_object then null; end $$;

-- ---------- Profiles table ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  phone       text,
  full_name   text,
  role        public.user_role not null default 'citizen',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is
  'Application profile per auth user. role drives authorization (Week 9).';

-- ---------- Row Level Security (authorization at the data layer) ----------
alter table public.profiles enable row level security;

-- A signed-in user can read only their own profile.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- A signed-in user can update only their own profile.
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- No insert/delete policies for users: rows are created by the
-- signup trigger below (security definer) and removed by cascade.

-- Least-privilege grants: the API roles get exactly these verbs.
grant select, update on public.profiles to authenticated;
revoke all on public.profiles from anon;

-- ---------- A user may never promote their own role ----------
create or replace function public.prevent_role_self_change()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Only administrators can change user roles';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_self_change on public.profiles;
create trigger profiles_prevent_role_self_change
  before update on public.profiles
  for each row execute function public.prevent_role_self_change();

-- ---------- Auto-create a profile on signup ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, phone, full_name, role)
  values (
    new.id,
    new.email,
    new.phone,
    new.raw_user_meta_data ->> 'full_name',
    'citizen'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Verification (read-only — safe to run) ----------
select table_name
from information_schema.tables
where table_schema = 'public' and table_name = 'profiles';

select policyname, cmd
from pg_policies
where schemaname = 'public' and tablename = 'profiles';
