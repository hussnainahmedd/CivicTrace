-- ============================================================
-- CivicTrace · Migration 003 · Complaint photos (Supabase Storage)
-- Run this in: Supabase Dashboard -> SQL Editor -> New query
-- Purpose: the private storage bucket the report form uploads
-- photos to. Files live under each citizen's own folder
-- (<user-id>/<timestamp>-<name>) — the same own-rows rule as the
-- complaints table. The bucket is PRIVATE: photos are only ever
-- shown through short-lived signed URLs to their owner.
-- Decision locked by the owner 2026-11-16 (report form plan §7.1).
-- ============================================================

-- ---------- PREFLIGHT ----------
-- Confirm you are in the CivicTrace project (eupgommtilvopwovixxe)
-- and that migration 002 already ran:
--   select count(*) from public.complaints;   -- should answer, not error

-- ---------- MIGRATION ----------

-- The bucket itself (10 MB per-file limit, matching the form).
insert into storage.buckets (id, name, public, file_size_limit)
values ('complaint-photos', 'complaint-photos', false, 10485760)
on conflict (id) do nothing;

-- Citizens can upload photos into their own folder only.
drop policy if exists "Citizens upload photos to their own folder" on storage.objects;
create policy "Citizens upload photos to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'complaint-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Citizens can read their own photos (needed for signed URLs).
drop policy if exists "Citizens read their own photos" on storage.objects;
create policy "Citizens read their own photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'complaint-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Citizens can delete their own photos.
drop policy if exists "Citizens delete their own photos" on storage.objects;
create policy "Citizens delete their own photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'complaint-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------- VERIFICATION ----------
-- After running, this should return one row: complaint-photos, public = false.
--   select id, public from storage.buckets where id = 'complaint-photos';
-- And in the dashboard: Storage -> complaint-photos exists, marked private.

-- ---------- ROLLBACK ----------
--   drop policy if exists "Citizens upload photos to their own folder" on storage.objects;
--   drop policy if exists "Citizens read their own photos" on storage.objects;
--   drop policy if exists "Citizens delete their own photos" on storage.objects;
--   delete from storage.buckets where id = 'complaint-photos';  -- bucket must be empty first
