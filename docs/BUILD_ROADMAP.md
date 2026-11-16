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
- [ ] **Day 2 — 2026-11-17 · AI suggestion card (report form, Phase B)**
  A small Python AI service (the YOLO models are Python) beside the
  NestJS backend on Render; the report form sends the photo, the service
  answers with detected classes + a suggested category/department, and
  the complaint advances Submitted → AI Analysed. Owner creates the
  second Render service from the click-list in that day's report.
- [ ] **Day 3 — 2026-11-18 · Officer complaint view + status actions**
  `/officer/complaints/:id` — the read-only detail (photo, pin, recorded
  status history) plus the action panel: mark Reviewed / Assigned /
  In Progress / Resolved, Reject, Duplicate — via a backend
  `PATCH /api/officer/complaints/:id/status` that validates the
  transition; the migration-004 trigger writes the history.
- [ ] **Day 4 — 2026-11-19 · Citizen verification**
  On the tracking page, a Resolved complaint gets two honest buttons:
  "Yes, it's fixed" (→ Verified) and "Not fixed" (→ Reopened, back in
  the department queue). The dashboard's verification card counts them.
- [ ] **Day 5 — 2026-11-20 · Live map page**
  Every complaint as a pin on the real Islamabad map, filterable by
  category and status. Privacy-safe public feed: location + category +
  status only, never who reported it.
- [ ] **Day 6 — 2026-11-21 · Admin console**
  The cross-department control view: all complaints, all departments,
  platform totals — real data only.
- [ ] **Day 7 — 2026-11-22 · User management**
  Admin creates officer accounts and assigns roles + departments
  (backend uses the service role, admin-gated; this is what fills the
  queues built on Day 1).
- [ ] **Day 8 — 2026-11-23 · Analytics**
  Reports per department and category, resolution times, hotspot
  areas — computed from real rows only.

## Parked (owner's call, not scheduled)

- Phone OTP provider (Vonage trial vs Twilio paid vs leave pending)
- Local Islamabad test photos for the AI models (honest local scores)
- Officer photo previews (storage is owner-folder only today)

## After Day 8

Buffer inside the 20–25 day window: fixes from the owner's nightly
checks, polish, README/docs completion, and demo preparation.
