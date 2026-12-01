-- CivicTrace migration 006 — privacy-safe public map feed (Day 5)
-- Owner runs this in the Supabase SQL Editor (project eupgommtilvopwovixxe).
--
-- What it does: creates ONE view exposing only the public-safe
-- columns of a complaint — id, category, status, latitude,
-- longitude, area_label, created_at — and grants SELECT on that
-- view to anon + authenticated so the public live map can read it
-- through PostgREST. It never exposes user_id, title, description
-- or photo_url, and it changes no existing table or policy.
--
-- PREFLIGHT (run first, paste the result back):
--   select to_regclass('public.public_complaint_map');
--   -- expect: null (view does not exist yet)
--
-- MIGRATION:
create or replace view public.public_complaint_map as
select
  id,
  category,
  status,
  latitude,
  longitude,
  area_label,
  created_at
from public.complaints
where latitude is not null
  and longitude is not null;

grant select on public.public_complaint_map to anon, authenticated;

-- VERIFICATION:
--   select count(*) from public.public_complaint_map;
--   -- then open https://civictrace-taupe.vercel.app/map — pins appear.
--
-- ROLLBACK:
--   drop view if exists public.public_complaint_map;
