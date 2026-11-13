-- ============================================================
-- CivicTrace · Migration 002 · Complaints (citizen dashboard)
-- Run this in: Supabase Dashboard -> SQL Editor -> New query
-- Purpose: the complaints a citizen files — the data behind the
-- dashboard's stats and the My Complaints list. One row per
-- report; the status follows the public lifecycle:
-- Submitted -> AI Analysed -> Reviewed -> Assigned ->
-- In Progress -> Resolved -> Verified (+ Rejected / Reopened /
-- Duplicate / Under Review).
-- ============================================================

-- ---------- Status lifecycle ----------
do $$ begin
  create type public.complaint_status as enum (
    'submitted', 'ai_analysed', 'reviewed', 'assigned',
    'in_progress', 'resolved', 'verified',
    'rejected', 'reopened', 'duplicate', 'under_review'
  );
exception when duplicate_object then null; end $$;

-- ---------- Complaints table ----------
create table if not exists public.complaints (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null check (char_length(title) between 4 and 120),
  description text check (char_length(description) <= 2000),
  category    text not null default 'other' check (category in (
    'road_damage', 'litter', 'streetlight', 'water_supply',
    'drainage_sewerage', 'waste_management', 'parks_environment',
    'traffic_safety', 'building_property', 'sanitation',
    'telecom_infrastructure', 'other'
  )),
  department  text not null check (department in (
    'Roads & Infrastructure', 'Electrical & Streetlight',
    'Waste Management', 'Water Supply', 'Drainage & Sewerage',
    'Parks & Environment', 'Traffic & Road Safety',
    'Building & Public Property', 'Sanitation & Public Facilities',
    'Telecommunications & Public Infrastructure'
  )),
  status      public.complaint_status not null default 'submitted',
  latitude    double precision check (latitude between -90 and 90),
  longitude   double precision check (longitude between -180 and 180),
  area_label  text,
  photo_url   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.complaints is
  'Citizen complaints. Status follows the public lifecycle; citizens verify resolutions.';

create index if not exists complaints_user_created_idx
  on public.complaints (user_id, created_at desc);

-- ---------- Keep updated_at honest ----------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists complaints_touch_updated_at on public.complaints;
create trigger complaints_touch_updated_at
  before update on public.complaints
  for each row execute function public.touch_updated_at();

-- ---------- Row Level Security (authorization at the data layer) ----------
alter table public.complaints enable row level security;

drop policy if exists "Citizens can read their own complaints" on public.complaints;
create policy "Citizens can read their own complaints"
  on public.complaints for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Citizens can create their own complaints" on public.complaints;
create policy "Citizens can create their own complaints"
  on public.complaints for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Citizens can update their own complaints" on public.complaints;
create policy "Citizens can update their own complaints"
  on public.complaints for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------- Grants (least privilege: no anonymous access at all) ----------
revoke all on table public.complaints from anon;
grant select, insert, update on table public.complaints to authenticated;
