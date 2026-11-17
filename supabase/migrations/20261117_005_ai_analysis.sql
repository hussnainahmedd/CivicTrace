-- ============================================================
-- CivicTrace · Migration 005 · AI analysis result
-- Run this in: Supabase Dashboard -> SQL Editor -> New query
-- Purpose: one column that stores the AI suggestion card's result
-- on the complaint it belongs to — the two models' detections plus
-- the suggested category/department (or null when nothing was seen
-- clearly). The backend writes it when POST /api/ai/analyze/:id
-- runs; the tracking page reads it back to render the card.
--
-- No policy change is needed: grants and RLS are table-level, so
-- the existing citizen (own rows) and officer (own department)
-- policies already cover this column. No status change is needed
-- either: 'ai_analysed' is already in the migration-002 enum, and
-- migration 004's trigger already logs the status step.
-- ============================================================

alter table public.complaints
  add column if not exists ai_analysis jsonb;

comment on column public.complaints.ai_analysis is
  'AI suggestion card result: { analyzedAt, roadDamage: {count, top_confidence, detections[]}, litter: {...}, suggestion: {category, department, confidence, reason} | null }. Null until the photo has been analysed.';

-- ---------- Verification (run after the migration) ----------
-- select column_name, data_type
--   from information_schema.columns
--  where table_schema = 'public'
--    and table_name = 'complaints'
--    and column_name = 'ai_analysis';
-- Expected: one row, data_type = jsonb.
