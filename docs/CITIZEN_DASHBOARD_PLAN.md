# CivicTrace — Citizen Dashboard Plan (ready to build on his word)

> Status: PLAN ONLY — prepared 2026-11-12 evening. No code written, nothing
> pushed, no database change made. The build starts only on Hussnain's go-ahead,
> one page at a time, same as login and landing.
>
> Where it lives: it replaces the intentionally-empty content of
> `frontend/src/pages/citizen/SignedInPage.tsx` at route `/dashboard`.
> That file's own comment says: "the citizen dashboard — your complaints, the
> live map and progress tracking — is the next page we build, and it will live
> here." The header (CIVICTRACE wordmark, user label, role chip, Sign out)
> stays as-is.

## 1. What the page is (locked design map)

- **Pattern:** CMC Smart City Dashboard & Civic Platform (the closest civic
  match from the Dribbble references) — sidebar + stat tiles + recent-reports
  table with status pills — restyled to the inspiration-pack identity:
  warm off-white paper `#f6f8f6`, deep navy ink `#172b3a`, teal primary
  `#087e78`, amber/red as status-only, Inter, thin borders, small-caps
  eyebrows, restrained shadows.
- **Not** the Urban Pilot dark theme (layout reference only for the admin
  console), not a generic govt dashboard.
- **Motion:** Framer Motion physics layer per his template prompt (spring
  entrance cascade like the login rebuild, subtle — never motion for its own
  sake), with `prefers-reduced-motion` respected.

## 2. Sections, in build order

1. **Greeting + quick actions** — "Good evening, <name>" + two primary
   buttons: **File a complaint** (goes to the filing page, the *next* page
   after this one) and **Track a complaint** (scrolls to the table / opens
   the tracking detail). A "Report → Track → Verify" mini-strip under it,
   same language as the landing page.
2. **Stat tiles (4)** — My complaints (total), In progress, Resolved,
   Awaiting my verification. Computed from the signed-in user's own rows
   only. Until real rows exist the tiles show the empty state ("No complaints
   yet — file your first one"), NOT invented numbers.
3. **My Complaints table** — columns: ID / title, category, department,
   sector, status pill, updated. Row click → tracking detail
   (Submitted → AI Analysed → Assigned → In Progress → Resolved → Verified,
   Citibox vertical-timeline pattern adapted to web). Filters: status chips
   + category select + text search (debounced). Empty state designed, not
   a blank table.
4. **Live mini-map card** — real MapLibre Islamabad map (same component
   family as the login MiniMapCard), the citizen's own complaints as pins;
   click a pin → that complaint. Sized `h-full w-full` (the 2026-11-12
   zero-height lesson — never `absolute inset-0` on a MapLibre container).
5. **Latest update feed** — the most recent status change across the user's
   complaints (from `complaint_history`), one line each with a timestamp.
   This is the feed the notification bell will later use.

## 3. Demo data rule (honesty, per DATA_MODEL.md + PRD)

- Demo rows carry `is_demo_data = true` and are **labelled "Simulated" on
  the card/table itself**, and are **excluded from any "real" statistics**.
- Decision for him (see §6): ship the dashboard with 4–5 labelled simulated
  complaints so the table, timeline and map are demonstrable on day one,
  or ship empty states only and let the first real filing populate it.
  Recommendation: simulated rows — a semester demo with an empty dashboard
  shows nothing, and the label keeps it honest.

## 4. Database that goes alongside this page (his rule: DB with every page)

Draft migration `20261112_002_complaints.sql` — **draft only, in this plan
file. He alone runs Supabase SQL in the SQL Editor; nothing here is applied.**
Delivered as copy-paste PREFLIGHT / MIGRATION / VERIFICATION when he says go.

Tables (fields from `docs/DATA_MODEL.md`, Postgres/Supabase spelling):

- `public.departments` — id uuid pk, name, slug unique, description,
  categories text[], contact_email, is_active, created_at. Seed with the 10
  proposed departments exactly as on the landing page (NOT official govt
  names — the landing page already says "proposed departments for this
  demonstration platform"):
  Roads & Infrastructure; Electrical & Streetlight; Waste Management;
  Water Supply; Drainage & Sewerage; Parks & Environment;
  Traffic & Road Safety; Building & Public Property;
  Sanitation & Public Facilities;
  Telecommunications & Public Infrastructure.
- `public.complaints` — id uuid pk, reporter_id uuid → auth.users
  (FK to `public.profiles.id`), title, description, category text,
  status text check (submitted, ai_analysed, reviewed, assigned,
  in_progress, resolved, verified, rejected, reopened, duplicate,
  under_review), department_id uuid → departments (nullable until AI/officer
  assigns), assigned_officer_id uuid nullable, priority text check
  (low, medium, high, urgent — set by department, never by the citizen),
  latitude/longitude numeric, sector text, address_text text,
  is_demo_data boolean default false, created_at, updated_at,
  resolved_at nullable, verified_at nullable.
- `public.complaint_photos` — id, complaint_id → complaints, url text,
  kind text check (report, evidence), uploaded_by_id uuid, created_at.
  Storage bucket decision still open (see §6) — photos need a bucket
  (`complaint-photos`, private, per-user folders) before the filing page.
- `public.complaint_history` — append-only: id, complaint_id, from_status,
  to_status, changed_by_id uuid, comment text nullable, created_at.
  No UPDATE/DELETE grants on this table, ever.
- `public.ai_analysis` — id, complaint_id, photo_id nullable,
  model text check (road-damage, litter), predictions jsonb
  (list of {label, confidence, bounding_box}), suggested_department_id
  nullable, created_at. Stored as a prediction, never as a fact.
- `public.notifications` — id, user_id, complaint_id nullable,
  type text check (status_change, assigned, verified, reopened),
  message text, is_read boolean default false, created_at.

RLS (least-privilege, same pattern as the profiles migration he already
applied and verified 2026-11-12):
- Citizens: SELECT/INSERT only their own complaints (reporter_id =
  auth.uid()); SELECT only their own photos/history/notifications.
- Officers: SELECT/UPDATE complaints where department_id = their
  department (from `public.profiles.department_id`); no DELETE.
- Admins: full read; writes through the backend only.
- `ai_analysis` rows are readable by the complaint's reporter and its
  department, writable by the backend service role only.
- Exact coordinates: visible to the reporter, the assigned department and
  admins only; public pages show approximate location (per DATA_MODEL.md).

## 5. Backend slice (NestJS, same pattern as the login slice)

- `GET /api/complaints?mine=true` — citizen's own complaints, paginated,
  RLS-enforced in Supabase; `GET /api/complaints/:id` returns complaint +
  history + photos + latest AI analysis. DTOs + ValidationPipe (Week 9),
  JwtAuthGuard + RolesGuard, ParseUUIDPipe on `:id`.
- **Known blocker, unchanged:** the deployed Vercel `/api` function still
  returns 500 FUNCTION_INVOCATION_FAILED (last re-checked 2026-11-12
  ~17:52 PKT). It needs his Vercel runtime log to diagnose and does NOT
  block login. For this page the fallback is the same as the login page's
  role chip: read the citizen's own rows straight from Supabase under RLS
  until the backend is fixed, and route status writes through the backend
  once it is healthy. Do not build a second write path around the API.

## 6. Decisions still his (one tap each — nothing chosen for him)

1. **Build order:** dashboard now (this plan), or file-a-complaint first?
   Recommendation: dashboard — the `/dashboard` slot is empty today and it
   is the page every login lands on.
2. **Demo rows:** 4–5 labelled "Simulated" complaints on day one, or empty
   states only? Recommendation: simulated rows (see §3).
3. **Photo storage bucket:** create `complaint-photos` (private) in
   Supabase Storage now, or defer to the filing page? Recommendation: defer
   — the dashboard needs no uploads; the bucket decision rides with the
   filing page.
4. **Next page after this one:** File a Complaint (photo + map pin + AI
   suggestion) — confirm, or pick the Live Map page instead.

## 7. Course concepts this page demonstrates (from COURSE_CONCEPT_MAP.md)

- W2: responsive grid — sidebar collapses to top bar on mobile; stat tiles
  4 → 2 → 1 columns.
- W6: regex real-time validation on the search box + filter inputs.
- W9: DTOs/ValidationPipe + Guards on the complaints endpoints.
- W10: TypeORM entities Complaint / ComplaintPhoto / ComplaintHistory /
  AIAnalysis / Notification with the relations in DATA_MODEL.md.
- W11–14: ComplaintCard / StatusPill / Timeline / MapView reusable
  components; `useComplaints` custom hook; AuthContext for session + role;
  controlled filter form; React Router (`/dashboard`, `/complaints/:id`).

## 8. What is NOT in this plan

- No code, no commit, no push — the README-with-every-commit rule means
  the README update rides with the build commit when he says go.
- No Supabase change — the SQL above is a draft until he runs it.
- No phone OTP work — still pending by his 2026-11-12 decision.
- No change to the login/landing pages.
