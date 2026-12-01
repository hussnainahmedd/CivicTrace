# CivicTrace — Daily Build Roadmap

Owner's directive (2026-11-16): **one complete page per day** — frontend +
backend together, at least 10 commits per day with clear messages, until
the owner says stop. If a page needs a database change, the migration SQL
ships in the repo AND is handed to the owner in chat; he runs it in the
Supabase SQL Editor at night, confirms, and the build is then verified
live. Roughly 20–25 days remain in the semester window, so the eight
build days below leave a wide buffer for fixes, polish and demo prep.

## Done before the daily builds

- [x] Landing page (live-map hero, geolocation, logo)
- [x] Login — Google, email + password, email OTP (phone OTP parked)
- [x] Citizen dashboard (real stats + My Complaints)
- [x] Report form (photo, pin picker, category → department routing)
- [x] Complaint tracking page (public lifecycle timeline)
- [x] Backend on Render (health + auth/me), frontend on Vercel
- [x] AI models trained (road damage + litter, YOLO11n)
- [x] Migrations 001 (profiles), 002 (complaints), 003 (photo storage)

## The daily builds

- [x] **Day 1 — 2026-11-16 · Officer foundation + Department Queue**
  Migration 004 (profiles.department, officer/admin RLS, status-history
  table + trigger, SQL-Editor role-promotion fix) · backend
  `GET /api/officer/queue` · `/officer` queue page with bucket filters ·
  officers are routed to their queue after sign-in.
  _Waiting on: owner runs migration 004 tonight, then live verification._
- [x] **Day 2 — 2026-11-17 · AI suggestion card (report form, Phase B)**
  A small Python AI service (the YOLO models are Python) beside the
  NestJS backend on Render; the report form sends the photo, the service
  answers with detected classes + a suggested category/department, and
  the complaint advances Submitted → AI Analysed. Owner creates the
  second Render service from the click-list in that day's report.
  _Built 2026-11-17:_ `ai/service/` (FastAPI + onnxruntime, no torch;
  `POST /analyze`, `GET /health`, optional `AI_SERVICE_TOKEN`) running
  the committed ONNX exports (`ai/models/{road-damage,litter}/best.onnx`,
  ~10.7 MB each); backend `POST /api/ai/analyze/:id` + `GET /api/ai/status`
  (guard 401, RLS-owns-complaint, signed-URL photo fetch, suggestion =
  strongest detection ≥ 35% confidence, idempotent on stored result);
  migration 005 (`ai_analysis` jsonb on complaints, no policy change);
  the AI suggestion card on the tracking page (analysing / detections /
  suggestion + "Use this suggestion" / honest nothing-detected, no-photo
  and service-unreachable states). The card lives on the tracking page,
  not the report form — the photo is only stored after filing. The stale
  "never committed to git" line in `ai/models/README.md` is fixed.
  _Waiting on: owner creates the Render AI service + sets AI_SERVICE_URL
  (and the shared AI_SERVICE_TOKEN) on both Render services, and runs
  migration 005 tonight — then live verification._
  _Prep note (research, 2026-11-16 — verified, not built):_ both
  `best.pt` weights ARE in the repo at head `4b6489fe`
  (`ai/models/road-damage/best.pt` + `ai/models/litter/best.pt`,
  ~5.5 MB each, YOLO11n) — checked via the GitHub tree API, so the
  Render service can copy them at build time. Runtime warning: Render free tier is
  512 MB RAM and full torch + ultralytics is heavy enough to risk
  OOM / very slow cold starts — prefer exporting both models to ONNX
  once (`yolo export model=best.pt format=onnx imgsz=640`) and running
  the service on `onnxruntime` only (small, fast, no torch at runtime).
  Export DONE 2026-11-16 (research prep, not a Day 2 commit): both
  models exported to ONNX with ultralytics 8.4.215
  (`format=onnx imgsz=640`, static input) and verified with
  onnxruntime 1.30.0 on a dummy 640x640 input — road output
  (1, 8, 8400) in ~0.30 s, litter output (1, 10, 8400) in ~0.23 s,
  both finite. The `.onnx` files (~10.7 MB each) are staged in the
  mirror at `ai/models/{road-damage,litter}/best.onnx` for Day 2 to
  commit (backup + notes in `~/workspace/tmp-onnx-export/`). The
  service therefore needs only `onnxruntime` + FastAPI + Pillow +
  numpy at runtime — no torch on Render. (Install note: the PyTorch
  CPU index 403s from this VM; the export used a PyPI torch install
  in a throwaway venv, since deleted.) No new migration is
  needed for the status step: migration 004's trigger already logs
  any status change, so the backend just PATCHes the complaint to
  `ai_analysed` (confirm the exact enum value in migration 002).
  The photo lives in the private `complaint-photos` bucket — the AI
  service must fetch it via a signed URL from the backend, never a
  public bucket. If nothing is detected, the card must say so honestly
  instead of guessing a category.
- [x] **Day 3 — built 2026-11-28 · Officer complaint view + status actions**
  `/officer/complaints/:id` — the read-only detail (photo, pin, recorded
  status history) plus the action panel: mark Reviewed / Assigned /
  In Progress / Resolved, Reject, Duplicate — via a backend
  `PATCH /api/officer/complaints/:id/status` that validates the
  transition; the migration-004 trigger writes the history.
  _Built 2026-11-28:_ backend `GET /api/officer/complaints/:id` +
  `PATCH /api/officer/complaints/:id/status` with a step-by-step
  transition table (illegal jumps answer 409); the detail page shows
  the report, the stored AI analysis read-only, the recorded history
  and only the legal next moves (Reject/Duplicate ask for confirmation
  first); queue rows link to it. No new migration. Photo previews stay
  storage-limited until officer read access is granted — the backend
  requests a signed URL and the page says plainly when storage refuses.
- [x] **Day 4 — built 2026-12-01 · Citizen verification**
  On the tracking page, a Resolved complaint gets two honest buttons:
  "Confirm resolved" (→ Verified) and "Still not fixed" (→ Reopened, back in
  the department queue). The dashboard's verification card counts them.
  _Built 2026-12-01:_ `POST /api/complaints/:id/verification` proves
  ownership + Resolved status (409 otherwise); the dashboard card
  lists awaiting reports with Verify links. No new migration.
- [x] **Day 5 — built 2026-12-01 · Live map page**
  Every complaint as a pin on the real Islamabad map, filterable by
  category and status. Privacy-safe public feed: location + category +
  status only, never who reported it.
  _Built 2026-12-01:_ `/map` + `GET /api/map/complaints` over
  migration 006's `public_complaint_map` view (safe columns only);
  the page states honestly until the owner runs migration 006.
- [x] **Day 6 — built 2026-12-01 · Admin console**
  The cross-department control view: all complaints, all departments,
  platform totals — real data only.
  _Built 2026-12-01:_ `/admin` + `GET /api/admin/overview` under
  migration 004's admin RLS; admins route to `/admin` after sign-in.
- [x] **Day 7 — built 2026-12-01 · User management**
  Admin creates officer accounts and assigns roles + departments
  (backend uses the service role, admin-gated; this is what fills the
  queues built on Day 1).
  _Built 2026-12-01:_ `/api/admin/users` (list/create/assign) with
  real-time validated forms; endpoints answer 503 until the owner
  sets `SUPABASE_SERVICE_ROLE_KEY` on the backend's Render env.
- [x] **Day 8 — built 2026-12-01 · Analytics**
  Reports per department and category, resolution times, hotspot
  areas — computed from real rows only.
  _Built 2026-12-01:_ inside the admin console — department/category
  bars, average time-to-resolved from status history, hotspot areas.

## Parked (owner's call, not scheduled)

- Phone OTP provider (Vonage trial vs Twilio paid vs leave pending)
- Local Islamabad test photos for the AI models (honest local scores)
- Officer photo previews (storage is owner-folder only today)

## After Day 8

Buffer inside the 20–25 day window: fixes from the owner's nightly
checks, polish, README/docs completion, and demo preparation.
