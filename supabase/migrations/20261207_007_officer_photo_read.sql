-- CivicTrace migration 007 — officer photo preview (read-only)
-- Owner runs this in the Supabase SQL Editor (project eupgommtilvopwovixxe).
-- APPLIED 2026-12-07 by the owner; verification listed 5 photo policies
-- (the 2 new ones below + the 3 citizen ones from migration 003).
--
-- What it does: adds TWO read-only SELECT policies on storage.objects
-- so the officer detail page can show the citizen's photo:
--   "Officers read photos of their department complaints" — an officer
--   may read a photo only when a complaint in their own department
--   (migration 004's current_user_department()) stores that exact
--   storage path in photo_url.
--   "Admins read complaint photos" — an admin may read any complaint
--   photo.
-- Scope is read-only and department-scoped: no upload, update or
-- delete rights are granted, and the three citizen policies from
-- migration 003 are untouched.
--
-- PREFLIGHT (run first, paste the result back):
--   select proname from pg_proc
--   where proname in ('current_user_role','current_user_department');
--   -- expect: 2 rows (migration 004 helpers)
--   select title, department, photo_url from public.complaints
--   where title = 'Pothole AI Test';
--   -- expect: 1 row, department Roads & Infrastructure, with a photo_url path
--
-- MIGRATION:
drop policy if exists "Officers read photos of their department complaints" on storage.objects;
create policy "Officers read photos of their department complaints"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'complaint-photos'
    and public.current_user_role() = 'officer'
    and exists (
      select 1 from public.complaints c
      where c.photo_url = storage.objects.name
        and c.department = public.current_user_department()
    )
  );

drop policy if exists "Admins read complaint photos" on storage.objects;
create policy "Admins read complaint photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'complaint-photos'
    and public.current_user_role() = 'admin'
  );

-- VERIFICATION:
--   select policyname from pg_policies
--   where schemaname = 'storage' and tablename = 'objects'
--     and policyname like '%photo%';
--   -- expect 5 rows: the 2 new policies + the 3 citizen policies.
--   Then in the app: officer login → queue → Pothole AI Test → the
--   photo renders instead of the unavailable notice.
--
-- ROLLBACK:
--   drop policy if exists "Officers read photos of their department complaints" on storage.objects;
--   drop policy if exists "Admins read complaint photos" on storage.objects;
