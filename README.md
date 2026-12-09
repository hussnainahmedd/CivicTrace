# CivicTrace

> **Status: In development — frontend started (landing page + login page built)**
>
> Development began on 2026-11-12. Both AI models are trained, the database lives in Supabase, and the first frontend page — login — is built. This README is updated with every commit, so it always reflects what actually exists.

**Smart Islamabad Civic Intelligence and Accountability Platform** — an individual BS Computer Science semester project.

---

## Overview

CivicTrace is envisioned as a modern civic-technology platform that connects citizens, municipal departments, and administrators through an intelligent complaint reporting and accountability system for Islamabad, Pakistan.

The objective is to make civic issue reporting, geographic visualization, department assignment, complaint tracking, and resolution verification more transparent and efficient — a digital municipal operations ecosystem for Islamabad.

The platform must feel like a real, professionally designed civic technology product, not a basic university CRUD project.

## Problem Statement

Citizens in Islamabad currently lack a single transparent channel to report civic problems, track what happens to their report, and verify whether the problem was actually fixed. Municipal departments receive issues without clear geographic context, classification, or accountability, and there is no shared, verifiable record of a complaint's journey from submission to resolution.

## Objectives

- Give citizens a clear way to report civic problems with photographs and a real location on an Islamabad map.
- Use AI to assist with complaint classification, so reports reach the right department faster.
- Give departments a structured queue: review, assign to officers, update status, and upload resolution evidence.
- Give administrators city-wide visibility into complaints, department workload, and performance.
- Let citizens track progress and verify whether a reported problem has actually been resolved.
- Keep every complaint's history visible and auditable.

## Proposed Department Structure

Specialized departments are proposed so complaints are routed by responsibility rather than treated as one generic issue. These are proposed platform departments, **not confirmed official Islamabad government department names**; their eventual mapping to actual government authorities must be researched. The structure is not yet finalized.

1. **Roads & Infrastructure** — potholes, road cracks, damaged roads, broken footpaths, road obstructions
2. **Electrical & Streetlight** — non-functional streetlights, damaged electrical poles, exposed electrical wiring, electrical infrastructure damage
3. **Waste Management** — garbage accumulation, illegal dumping, overflowing garbage bins, littering, waste collection problems
4. **Water Supply** — water leakage, broken pipelines, water shortages, damaged water connections
5. **Drainage & Sewerage** — blocked drains, overflowing manholes, sewerage leakage, waterlogging
6. **Parks & Environment** — damaged parks, broken playground equipment, fallen trees, green-belt damage, environmental cleanliness
7. **Traffic & Road Safety** — damaged traffic signs, malfunctioning traffic signals, missing road markings, road safety hazards
8. **Building & Public Property** — damaged public buildings, broken public facilities, public property maintenance, unauthorized public-space encroachments
9. **Sanitation & Public Facilities** — dirty public spaces, damaged public toilets, public facility maintenance
10. **Telecommunications & Public Infrastructure** — damaged public utility cabinets, exposed communication cables, damaged communication infrastructure

## AI Models

AI integration is a major part of the project. Both planned models have been **genuinely trained** (YOLO11n, trained on Kaggle) and their weights and metrics live in this repository under `ai/models/`. The figures below are measured on the international training datasets — **not** on Islamabad photographs. A local Islamabad test set is still to be collected and evaluated, and international accuracy is never presented as local accuracy.

### Model 01 — Road Damage Detection

- **Proposed dataset:** RDD2022 (Road Damage Detection 2022)
- **Potential categories:** potholes, longitudinal cracks, transverse cracks, alligator cracks
- **Planned behaviour:** a citizen uploads a photograph of a damaged road; the trained model detects visible damage, identifies possible categories, returns prediction confidence, draws bounding boxes where supported, and the system recommends the Roads & Infrastructure Department.
- **Trained (2026-11-12):** YOLO11n, 10 epochs on all RDD2022 countries — full-validation mAP50 **0.4599** (precision 0.5310, recall 0.4498). On the India-only validation subset (1,204 images — the closest available proxy for Islamabad conditions) mAP50 is **0.2664**; transverse cracks (D10) are almost undetected there (AP50 0.0021) while alligator cracks (D20) are strongest (0.4591). Weights: `ai/models/road-damage/best.pt`. Local Islamabad evaluation is still pending — see `ai/evaluation/`.

### Model 02 — Garbage and Litter Detection

- **Proposed dataset:** TACO (Trash Annotations in Context)
- **Potential categories:** plastic bottles, plastic bags, wrappers, cans and containers, paper and cardboard, other visible litter
- **Planned behaviour:** a citizen uploads a photograph of garbage or litter; the model detects visible waste objects, returns predicted categories and confidence, and the system recommends the Waste Management Department.
- **Trained (2026-11-12):** YOLO11n, 50 epochs on TACO narrowed to 6 classes (Bottle, Can, Paper, Plastic bag - wrapper, Cup, Carton) — validation mAP50 **0.5234** (precision 0.6561, recall 0.4939). Weights: `ai/models/litter/best.pt`. Local Islamabad evaluation is still pending.

### Additional AI capabilities to investigate

Duplicate complaint detection, complaint text classification, complaint summarization, severity estimation, priority recommendations, before-and-after image comparison, and geographic hotspot analysis. These will be evaluated on available data, feasibility, development time, and actual value.

## Proposed Datasets

- **RDD2022** — road damage detection
- **TACO** — litter detection
- **OpenStreetMap** — geographic information for Islamabad
- **Locally collected and labelled Islamabad photographs** — for model evaluation and improvement
- **Actual citizen-submitted reports** — once the application is operational

## Real Islamabad Geographic Map

A defining characteristic of CivicTrace is its actual geographic foundation — real geographic information, not a decorative or fictional map.

Technologies and sources to investigate later include OpenStreetMap, MapLibre GL, Leaflet, PostgreSQL with PostGIS, and reliable geographic datasets for Islamabad.

Planned map capabilities include actual Islamabad roads and streets, geographic locations and landmarks, sector boundaries wherever reliable data is available, interactive complaint markers, marker clustering, category / department / status filters, geographic heatmaps, location-based complaint submission, clickable issue markers with detailed complaint information, and geographic issue distribution analytics.

The number of Islamabad sectors included in the initial release has not yet been decided.

## Proposed Application Capabilities

- **Citizens:** report civic problems, upload photographs, select the location on an interactive Islamabad map, receive AI-assisted classification, track complaint progress, view relevant public issue information, receive status notifications, verify resolution.
- **Departments:** receive assigned complaints, review reported issues, view AI-generated recommendations, assign work to officers, update complaint statuses, upload repair and resolution evidence, track pending and completed work, monitor department performance.
- **Administrators:** manage users and departments, monitor all complaints, manage assignments, review reports and analytics, monitor city-wide issue patterns, oversee department performance.
- **Complaint lifecycle (proposed):** Submitted → AI Analysed → Reviewed → Assigned → In Progress → Resolved → Verified, with additional states such as Rejected, Reopened, Duplicate, and Under Review where needed.
- **Analytics (calculated from actual records only):** total / pending / resolved complaints, average resolution time, department workload, distribution by category, geographic concentrations, repeated issue locations, department performance, resolution verification rates.

The final navigation structure and exact page list have not yet been finalized.

## Data Integrity Principles

- Where genuine historical Islamabad complaint data is unavailable, carefully generated demonstration records may be used — but **simulated complaints must never be represented as genuine government records**. Demo data must be clearly identified as simulated.
- The distinction between actual records, external datasets, AI predictions, and simulated demonstration activity must always remain clear.
- No fake government partnerships, official department endorsements, government integrations, verified complaint statistics, real citizen testimonials, real officer identities, official certifications, or performance claims.
- Actual government integration must not be claimed unless it is genuinely established.
- AI predictions must be presented as predictions, not guaranteed conclusions.
- Any demonstration statistics must be labelled appropriately. No fabricated statistics.

## Design Vision

Premium SaaS + Smart City Technology + Civic Intelligence + Modern Editorial Design. Professional, trustworthy, modern, technological, geographic, data-driven, human-designed, and visually distinctive.

- Not a generic government portal. Not a generic admin dashboard. Not an ordinary university-project interface.
- Physics-based motion for interface interactions (inertia, momentum, spring physics, elasticity, friction, magnetic attraction, parallax, smooth interpolation) — purposeful and professional, never excessive.
- Premium typography, strong visual hierarchy, carefully selected colors, clean layouts, sophisticated data visualization, high-quality icons, geographic visual elements, consistent spacing, and strong contrast and readability.
- Avoid excessive glassmorphism, neon gradients, floating blobs, generic AI illustrations, unnecessary stock photography, excessive rounded cards, unnecessary animations, giant meaningless text, and template-like layouts.
- Dedicated experiences for desktop, laptop, tablet, and mobile — not merely a scaled-down desktop interface. Semantic HTML, keyboard navigation, visible focus states, screen-reader support, accessible forms, proper color contrast, and reduced-motion support.

## Technology Direction

**Decided (2026-11-11):**

- **Frontend:** React.js (Vite + TypeScript + Tailwind CSS), with the design system from the approved frontend design decision (2026-11-12)
- **Backend:** NestJS / Node.js
- **Database:** Supabase (PostgreSQL + Supabase Auth) — decided 2026-11-12; the project owner created the Supabase project
- **AI:** Python + YOLO11n, trained on Kaggle — both models delivered (see above)

**Still pending (owner decides):**

- **SMS provider for phone OTP** — **pending by decision (2026-11-12):** Twilio free trials are unavailable in Pakistan, so no SMS provider is connected yet. The phone sign-in form is fully built and activates unchanged the day a provider is connected.
- **Development roadmap dates** — not finalized.

## Repository Structure

```
CivicTrace/
├── README.md            # This file — project overview
├── frontend/            # React app (citizen, department, admin experiences)
│   ├── public/
│   └── src/
│       ├── assets/ components/ features/ pages/
│       ├── hooks/ services/ store/ routes/
│       └── styles/ types/ utils/
├── backend/             # NestJS API
│   ├── src/
│   │   ├── app/ common/ config/ database/
│   │   └── modules/     # auth, users, departments, complaints, officers,
│   │                    # notifications, analytics, ai-analysis, uploads, geo
│   └── test/            # unit + e2e
├── ai/                  # Model training, inference, evaluation
│   ├── datasets/        # rdd2022, taco, local-islamabad (notes only)
│   ├── training/        # road-damage, litter
│   ├── inference/ evaluation/ models/ notebooks/
├── supabase/            # Database migrations (run in the Supabase SQL Editor)
│   └── migrations/
└── docs/                # Project documents (see below)
```

Every folder has a short README explaining what belongs there. Structure only — no code yet.

## Project Documents

| Document | What it covers |
|---|---|
| [docs/PRD.md](docs/PRD.md) | Product requirements — users, features, complaint lifecycle, success criteria |
| [docs/SECURITY.md](docs/SECURITY.md) | Security rules — auth, roles, validation, data protection, audit logging |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design — big picture, structure, complaint flow, module map |
| [docs/API_CONTRACT.md](docs/API_CONTRACT.md) | Planned API endpoints (not implemented yet) |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | Planned database entities and relations |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Development phases, in order |
| [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) | How to demonstrate the finished product |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Decision log — what is decided, what is still pending |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | How to work on this project |
| [docs/SETUP.md](docs/SETUP.md) | Planned setup steps (not runnable yet) |

## Pending Decisions

The following decisions are explicitly **not made** and will not be made without the project owner's approval:

- SMS provider for phone OTP — pending by decision (2026-11-12): Twilio trials are unavailable in Pakistan; phone login goes live when a provider is connected.
- Development roadmap dates — not finalized.

## Development Status

**In development** — started 2026-11-12 on the owner's go-ahead. This README is updated with every commit.

### What's built

- **AI models (trained 2026-11-12):** road damage + litter YOLO11n weights, training metrics and the India-only evaluation, in `ai/models/` and `ai/evaluation/`.
- **Frontend — landing page (2026-11-12, rebuilt v3 2026-11-13):** the public face of the platform at `/` and the top of the product flow (**landing → login → dashboard**). Zevqyn-style sticky header with **Log in / Sign up** at the top right (it becomes "Open dashboard" when signed in) and the pin-and-check **logo** (also the browser-tab favicon). After the owner judged v1/v2 as reading "AI-made", v3 breaks the template formula: the hero **is** the live 3D Islamabad map, full-bleed, with display type over it (Bricolage Grotesque poster type), a tilted simulated report card floating on the map, a rotated ink ticker of the departments, a rotating **simulated live-activity feed**, Report → Track → Verify as editorial rows with mock-UIs, the ten proposed departments as an index list, a dark AI band that shows an illustrated detection next to the models' **real validation metrics**, divided role columns, and a giant footer wordmark — all under a film-grain texture. Both the landing hero map and the login side map open on the **visitor's own live location** when the browser allows it (pulsing "You are here" dot; Islamabad stays the fallback).
- **Frontend — landing v4, the Lumen port (2026-11-18, owner-confirmed after an 8-template review):** the landing's design language now comes from **Lumen** (a free MIT SaaS template by Vantle), re-skinned to CivicTrace's light identity and re-implemented in React + Framer Motion — Lumen's Three.js hero is replaced by the live Islamabad map, which stays the hero. New: a **floating pill nav** that hides on scroll-down; a **telemetry strip** in the hero (live map · 10 departments · 2 AI models · 7-step timeline — all real facts, no invented metrics); a **scroll-fill statement** whose words light up as you read; **How it works as a pinned three-stage story** (Report → Track → Verify) with a progress rail; a **spotlight bento** whose cells carry live mini-UIs — the real mini map, the litter model's 0.52 mAP50 ring, a category→department routing diagram with travelling dots, the 7-step lifecycle, the platform's always-on accountability toggles, and a confidence meter built from the real "Paper 70%" live test (suggestion shown, officer kept it with Roads); an **officer-console mockup** that tilts flat as you scroll, showing this project's own two test reports; **rolling counters** over a giant outlined PUBLIC backdrop; and an **FAQ accordion** with straight answers (including that this is a student demo). The login page wears the same language — Bricolage poster headline, pill buttons and method toggle, 20px card — with its map side and every auth flow untouched. Footer credits the template, as its MIT license asks.
- **Frontend — public pages split (2026-12-01, owner's direction):** the public site is no longer one long landing page. The home page (`/`) stays the professional front door — live-map hero, department ticker, scroll-fill statement, an "Explore CivicTrace" page index, rolling counters and the CTA — while each topic now has its own routed page in the same Lumen-port design language: **`/how-it-works`** (the pinned Report → Track → Verify story), **`/platform`** (spotlight bento, simulated live feed, roles), **`/console`** (officer-console mockup), **`/departments`** (the ten proposed departments), **`/ai`** (trained models + honest limits) and **`/faq`** (accordion). The floating pill nav and footer link to the pages (with active-page highlighting), each page sets its own browser title, and route changes scroll back to the top. No section content was rewritten for the split — the same verified sections moved to their own pages, so the honest-data rules (simulated content labelled, real metrics only) carry over unchanged.
- **Frontend — login page (2026-11-12):** split-screen sign-in with a real 3D Islamabad map (MapLibre + OpenStreetMap data). Methods: **Google**, **email + password**, **email + one-time code**, **phone number + SMS code** (no GitHub — the platform is for citizens). Every field validates in real time with regular expressions. After login, the app lands on an intentionally empty page where the citizen dashboard will be built next. Authentication runs on Supabase Auth — **connected and live-tested on the Vercel deployment on 2026-11-12: Google, email + password and email code all verified working** (code emails send through Gmail SMTP on port 465; the project's Email OTP length is set to 6 to match the page's 6-digit input). Phone OTP is implemented but its provider is pending (see Pending Decisions). The sign-in column is choreographed, not static: a spring entrance cascade, a live mini 3D map card inside the column, ambient Margalla-contour linework with a pointer glow, the form lifted into a card, and a Report → Track → Verify ticker that cycles on a timer — all loops respect `prefers-reduced-motion`. Without keys in `frontend/.env`, the page falls back to a clearly labelled demo mode where sign-in is simulated and codes are shown on screen. Layout: an even **2fr / 2fr** split between the sign-in column and the map panel (owner's direction, 2026-11-12). The blank-map fault — MapLibre's own stylesheet repositions the map container, which collapsed it to zero height — was root-caused by local replication against a mirrored tile server and fixed the same evening (map containers now size with `h-full w-full`); both maps render real Islamabad streets. The login side map (and the landing hero map) also opens on the visitor's own live location when the browser allows it. **Role routing fix (2026-12-09, owner-reported — admins saw the citizen dashboard for 5–10 s after sign-in):** every sign-in (email + password, email OTP, phone OTP, Google) now reads the role first via the existing `GET /api/auth/me` and lands directly on that role's home — admin → `/admin`, officer → `/officer`, citizen → `/dashboard` (new shared helper `features/auth/routeByRole.ts`, 8 s timeout, falls back to `/dashboard` if the role cannot be read, where the dashboard's own redirect still applies). Google OAuth now returns to `/login`, which routes the returning user the same way, and the dashboard renders a neutral loading state until the role is confirmed instead of flashing citizen content. Sign-up is unchanged — new accounts are always citizens.
- **Citizen dashboard (2026-11-13):** the empty post-login slot is now the real dashboard — time-of-day greeting, four stats computed from the citizen's OWN complaints (total / in progress / resolved / awaiting verification), the My Complaints list (status pills across the full lifecycle), a report CTA and a verification card. Its database arrived alongside it, per the standing rule: **migration 002** creates `public.complaints` (status enum for the whole lifecycle, category + department checks, lat/lng, RLS so citizens read/insert/update only their own rows, no anonymous access). Until the owner runs migration 002 in Supabase, the dashboard honestly shows a "database pending" state instead of a fake empty list. The owner ran migration 002 on 2026-11-13, before the dashboard push, and checked the live page himself that night.
- **File a Complaint + tracking (2026-11-16):** `/report` is now the real reporting form, built to the plan in `docs/REPORT_FORM_PLAN.md` with the owner's four locked decisions. One focused column: an optional photo (camera or gallery, preview + retake), title and description validated in real time against exactly the checks migration 002 enforces (4–120 / ≤2000 chars), a **pin picker on the real Islamabad map** (the map flies to the citizen's own location and starts the pin there; drag or tap to correct it; the area field pre-fills from OpenStreetMap reverse geocoding and stays editable), and a category select whose **department is shown openly and stays editable** (litter + waste both route to Waste Management; `other` falls back to Roads & Infrastructure). Submit writes one row to `public.complaints` with status `submitted` and lands on **`/complaints/:id` — the tracking page**: the complaint's real lifecycle timeline (Submitted → AI Analysed → Reviewed → Assigned → In Progress → Resolved → Verified), its photo, pin and department, with off-path statuses (rejected, duplicate, reopened, under review) shown as what they are. Dashboard rows link to it. The **AI suggestion card is Phase B** — it waits for the deployed `/api` fix, and nothing on the form pretends an AI has read the photo. Photos upload to a private Supabase Storage bucket (`complaint-photos`, per-citizen folders, signed-URL display) created by **migration 003**, which the owner runs in the SQL Editor; until then the form says so honestly and still files text + pin reports.
- **Department queue — Day 1 of the daily builds (2026-11-16):** the officer side opens. **Migration 004** gives every profile a `department`, adds officer/admin Row Level Security on complaints (an officer reads and updates only their own department's complaints; the database enforces it, not the UI), creates the `complaint_status_history` audit table — a trigger records every status change, whoever made it — and fixes migration 001's role guard so role changes from the SQL Editor count as administrator actions (without it, no officer could ever be promoted). The backend gains `GET /api/officer/queue` (guard → officer role → department scope, queried with the caller's own token so RLS applies), and **`/officer`** is the queue page: the department's complaints newest-first, bucket filters (needs action / in progress / resolved / closed) with live counts, and honest states for citizens (the API's 403, shown as such), officers without a department, and an empty queue. Officers are routed to their queue right after sign-in. Opening one complaint and acting on it is Day 3 of the daily builds — the full plan lives in `docs/BUILD_ROADMAP.md` (one complete page per day from 2026-11-16, per the owner's directive).
- **AI suggestion card — Day 2 of the daily builds (2026-11-17):** the report form's Phase B is live. A small Python AI service (`ai/service/`, FastAPI + onnxruntime only — no torch at runtime, so it fits Render's 512 MB free tier) runs the two trained YOLO11n models as exported ONNX files (`ai/models/{road-damage,litter}/best.onnx`, ~10.7 MB each, committed in the repo so the service needs no download step) and answers with what each model detected. The NestJS backend gains `POST /api/ai/analyze/:id` — guard first, then the citizen's own complaint (RLS hides anyone else's), the photo fetched through a short-lived signed URL from the private bucket, the bytes posted to the AI service, and the detections turned into one suggested category + department — plus `GET /api/ai/status` so the UI knows whether the AI service is even there. The suggestion is the strongest detection above 35% confidence (road damage → Road damage / Roads & Infrastructure; litter → Litter / Waste Management); below that, or with nothing detected at all, the card says so honestly and suggests nothing. The result is stored on the complaint by **migration 005** (`ai_analysis` jsonb) and the status advances Submitted → AI Analysed, with migration 004's trigger writing the history row. The tracking page shows the **AI suggestion card**: an analysing state, the detections with confidences, the suggestion with a "Use this suggestion" button (the citizen's filed category stays until they tap it), and honest states for no photo, a missing result, and an unreachable AI service. Until the owner creates the second Render service and sets `AI_SERVICE_URL` on the backend, the card says the AI isn't connected yet instead of pretending an AI looked. The owner runs migration 005 and creates the Render service at night; live verification follows.
- **Validation + session pass (2026-11-18):** a full audit of every form against the course outline, ordered by the owner before Day 3. Findings: the auth forms and the report form already validated in real time with regexes (email, Pakistani mobile, 6-digit code; password = 8+ characters with a lowercase letter, an uppercase letter and a number, shown as a live checklist — matching the Supabase project password policy the owner set (lowercase, uppercase letters and digits); complaint title/description mirror migration 002 exactly) — what was missing is now fixed. (1) **Session rule:** the Supabase session now lives in `sessionStorage` instead of the default `localStorage`, so closing the tab (or the browser) signs the citizen out — session-cookie behaviour, per the owner's instruction; the demo session follows the same rule. (2) A failed sign-up password now shows the broken rule as a message under the field, not only the checklist. (3) `POST /api/ai/analyze/:id` validates the id with `ParseUUIDPipe` (Week 9 pipes) — a malformed id is a clean 400 instead of a database round-trip. (4) The report form's area label is capped at 120 characters. One boundary stays honest: accounts created in the Supabase dashboard (how officer accounts are issued) bypass the app's forms, so their password strength is governed by the project's Supabase password policy, which the owner sets in the dashboard.
- **Officer complaint view + status actions — Day 3 (built 2026-11-28 on the owner's go):** queue rows now open **`/officer/complaints/:id`**, the officer's working view of one report: the citizen's words, area and map pin, the stored AI analysis read-only (detections + suggestion, with the honest note when the suggestion differs from the filed category), the recorded status history from migration 004's trigger, and an action panel. The backend gains `GET /api/officer/complaints/:id` and `PATCH /api/officer/complaints/:id/status` (`ParseUUIDPipe` + a status DTO); the service validates every move against a step-by-step transition table — Reviewed → Assigned → In Progress → Resolved, with Reject/Duplicate closing a report from any working stage and Resolved left waiting for citizen verification — and answers illegal jumps with 409 instead of writing a wrong timeline. The update re-checks the current status, so two officers acting at once cannot both win. No new migration was needed: migration 004 already grants officers department-scoped updates and writes the history, and migration 005 supplies `ai_analysis`. **Officer photo preview — fixed by migration 007 (applied 2026-12-07, owner ran it in the SQL Editor):** two read-only storage policies now let officers view photos of complaints in their own department and admins view all complaint photos — the backend's signed-URL request succeeds and the photo renders on the detail page. The three citizen policies from migration 003 are untouched, and no upload or delete rights were granted. Verification listed all 5 photo policies; the app proof (officer opens Pothole AI Test and sees the photo) is the owner's check. Local verification: frontend + backend builds green; backend boot test — health 200, officer detail/status endpoints 401 without a token and with a fake token; a transition harness proved AI Analysed → Resolved is blocked with 409 while AI Analysed → Reviewed succeeds and returns the next legal moves.
- **Citizen verification — Day 4 (built 2026-12-01 on the owner's go):** a Resolved complaint now gets the citizen's verdict on its tracking page — **Confirm resolved** (→ Verified) or **Still not fixed** (→ Reopened, back in the department queue, with a confirmation step first). The backend gains `POST /api/complaints/:id/verification` (`ParseUUIDPipe` + an action DTO): ownership is proven explicitly (officer/admin RLS can read more, so only the filing citizen may verify), only a Resolved complaint can be verified (anything else answers 409), and the update re-checks the status so a double-tap cannot write a wrong timeline. Migration 004's trigger records the verdict in the status history; no new migration. The dashboard's verification card now lists the awaiting reports with Verify links. Local verification: builds green; a stubbed-service harness proved confirm→Verified, dispute→Reopened, non-owner→404, not-resolved→409; boot test — verification 401 without a token.
- **Live map page — Day 5 (built 2026-12-01):** `/map` shows every complaint as a status-coloured pin on the real Islamabad map, filterable by category and status, with a public-details panel (area, category, status, date). The feed is privacy-safe by construction: **migration 006** creates the `public_complaint_map` view exposing only id/category/status/latitude/longitude/area_label/created_at — never who reported it, never the title, description or photo — and the backend serves it at `GET /api/map/complaints` (public, no token). Until the owner runs migration 006, the endpoint answers 503 and the page says the feed is not switched on yet while the map itself renders. The home page's Explore index and the dashboard now link to it.
- **Admin console + analytics + user management — Days 6–8 (built 2026-12-01):** `/admin` is the cross-department control view: platform totals (reports, active, awaiting verification, verified), reports by department and category with bars, average time-to-resolved computed from the recorded status history, hotspot areas, and the latest reports across departments — all from real rows via `GET /api/admin/overview` under migration 004's admin RLS (admin role checked in the service, 403 otherwise). User management lists every profile and can create officer/admin accounts and reassign roles + departments (`/api/admin/users`), with the create form validating email and password in real time against the same rules as sign-up. **Full CRUD (2026-12-09, on the owner's direction):** every user row also has Delete (`DELETE /api/admin/users/:id`) behind an inline confirm step — deleting an account permanently removes it and all of its reports (the database cascade), and the console reports how many reports went with it. The backend refuses self-deletion (403) and deleting the last admin account (409); the signed-in admin's own row shows no Delete button at all. The role/department edit path (role select + department select + Save per row) was re-verified at the same time: role→citizen disables the department select, and an admin row's department select stays inert. Deleting an account also removes that user's photo files from the `complaint-photos` bucket (collected from the complaint rows plus a listing of the user's own folder, removed via the service-role storage client before the account itself is deleted). A storage failure never blocks the delete — the console reports how many photos were removed and names any that could not be removed. Creating accounts and changing other people's roles needs the Supabase service role, so those endpoints answer an honest 503 until the owner sets `SUPABASE_SERVICE_ROLE_KEY` on the backend's Render environment; the console shows that message instead of pretending. Admins are routed to `/admin` after sign-in, like officers to their queue. **Admin shell redesign (2026-12-07, on the owner's direction):** `/admin` is now a real admin console in the TailAdmin language — a dark ink sidebar (Overview / Analytics / Reports / User management, with sign-out at the bottom; it collapses to a hamburger drawer on mobile), a topbar with the current section and the signed-in admin, KPI stat cards, and the recent reports and users as proper data tables (Report, Category, Department, Area, Date, Status pill; users with role/department selects + Save). The shell vocabulary is ported from TailAdmin Free React (MIT) — no template code is vendored — into CivicTrace's own tokens (ink sidebar, teal accent, paper content), credited in the page footer. All data flow, guards and honest states are unchanged. **Admin audit fixes (2026-12-07, same day — owner reported "many bugs", each reproduced in a scripted browser run before fixing):** the sidebar highlight now follows the section actually scrolled into view; success/error banners scroll into view when they appear while the admin is down at the users table; the mobile drawer closes on Escape and moves focus in on open / back to the trigger on close; a non-admin now gets a standalone "Administrators only" page with no admin shell around it; the unavailable state has Try again / Sign in again actions instead of a dead end; the sidebar brand drops its tagline so it never wraps.
- **AI decision layer + QA pass (2026-12-01):** the suggestion logic is now a decision layer, not just "strongest detection wins": a suggestion needs the winning model at ≥ 35% **and** a clear margin — when the other model also fired at ≥ 30% within 10 points, the result is stored as *uncertain* with no suggestion and the card says "Too close to call — the officer decides"; lone winners are labelled strong (≥ 60%) or moderate so borderline reads are never oversold. A harness proved the cases (road 40% vs litter 38% → uncertain; road 45% vs litter 30% → road suggestion; lone litter 70% → litter suggestion). The models themselves are unchanged — a real accuracy improvement still needs Islamabad photos to fine-tune on. The same pass fixed theme contrast (status amber/red darkened to pass WCAG AA on their tinted backgrounds: 5.46 / 5.40, was 4.16 / 4.09) and a stale dashboard link left over from the public-pages split. Live verification after the push: `/map` and `/admin` serve 200 with the new bundle, backend health ok, verification/admin guards answer 401 unauthenticated, and the map feed answers 503 until migration 006 runs. The pending-feed message covers any feed error until the view exists, so the map page never pretends pins are live before they are.
- **Loading + speed pass (2026-12-09, owner-reported with two screen recordings — pages sat blank white or half-empty for seconds):** measured first in a real browser (Fast 3G): the whole app shipped as one 1.9 MB JavaScript file, so `/login` took 11.4 s to first paint and the form 11.1 s; with the backend asleep, the officer queue held its skeleton rows for 30 s and the admin stat cards stayed empty white boxes for 30 s, and a signed-in admin opening `/login` after Google sign-in waited on a bare "Signing you in…" line. Fix (frontend only): every route is now lazy-loaded (`React.lazy` + a branded loading shell, so a route change never blanks the page) and the map library (1.06 MB) travels with the map chunks only — the login route now needs ~150 KB instead of ~530 KB; a static splash paints the instant the HTML arrives; Google Fonts load once instead of twice (serial stylesheet + CSS `@import`); every backend call is bounded (`fetchWithTimeout`: role 5 s, data 10 s) so a sleeping backend lands on an honest retryable "didn't answer" state instead of holding a loading screen; the role is cached in `sessionStorage` per user id (cleared on sign-out) so repeat visits route instantly with no network call, and the dashboard re-checks an unreadable role every 15 s in the background so an officer/admin is still routed home as soon as the backend wakes. The dashboard now paints its own shell (labelled stat skeletons, no citizen content) while the role resolves instead of a bare loading line, the login page shows a real routing shell (logo + spinner) while the role is read and shows it at once for a Google return (`#access_token` in the URL), and the admin stat cards are labelled skeletons (icons + labels + pulsing values) while the overview loads. Measured after the fix (same browser, Fast 3G, production-style gzip): `/login` first paint 0.6 s, form 1.9 s; `/` first paint 0.6 s, hero 1.9 s; admin Google-return lands on `/admin` in 2.2 s warm; with the backend asleep (30 s wake) the login shell shows at 1.8 s, the dashboard fallback at ~7 s, and the admin console at ~32 s when the backend answers — never a blank page. No design, copy, auth or data changes; sessionStorage sessions and all role routing unchanged.
- **Typography + theme redesign (2026-12-09, owner-reported — "the pages are totally looking like ai made"):** three typefaces with jobs, one Google Fonts `<link>` (`display=swap`, limited weights, no new render-blocking cost): **Bricolage Grotesque** (700/800) for poster-style display headlines and all `h1`s, **Public Sans** for body text, **JetBrains Mono** for eyebrow labels, stat numbers, complaint meta (area · date), status pills and timestamps. Tokens in `frontend/src/styles/index.css`: `.eyebrow` is now mono, new `.ct-stamp` ticket-stamp tag (used on the landing demo-feed "SIMULATED" label) and `.ct-grid-bg` map-grid texture (landing hero). Accent words that were Fraunces italic are now Bricolage bold. No layout, flow, copy (beyond the stamp label), functionality, backend or auth changes; the speed work from the row above is untouched (same single font link, same lazy chunks).
- **Backend — auth slice (2026-11-12):** NestJS API in `backend/` — `GET /api/health`, plus `GET /api/auth/me` protected by a guard that verifies the Supabase JWT (Week 9: guards, authentication, authorization). The empty dashboard page reads the caller's role from it live. Boot-tested under the `/api` prefix: health 200, unauthenticated `/auth/me` 401.
- **Hosting — Vercel frontend + Render backend (backend moved 2026-11-16):** the **frontend** (Vite) deploys on Vercel from the root `vercel.json` (a single frontend service now; its internal rewrite to `index.html` keeps SPA routes like `/login` and `/dashboard` alive on direct visits). The **backend** (NestJS) originally deployed as a second Vercel service under `/api` (decided 2026-11-12), but Vercel Services (beta) packaged the function without its `node_modules` — every invocation died with `Cannot find module '@nestjs/common'` (500 FUNCTION_INVOCATION_FAILED, confirmed from the runtime log; pinning the service's install/build commands did not cure it). On the owner's decision the backend moved to a **Render Web Service** (root `backend`, build `npm install && npm run build`, start `npm run start:prod`, env `SUPABASE_URL` + `SUPABASE_ANON_KEY`), and the frontend calls it cross-origin via `VITE_API_BASE_URL` — the same shape as his Zevqyn stack. The backend's CORS allowlist (env `CORS_ORIGINS`, defaulting to the Vercel origin + localhost) names the frontend origin explicitly. The Vercel URL is registered in Supabase (Site URL + redirect URLs) alongside localhost for development.

### Course concepts in this build

From the Full Stack Web Development course outline: authentication & authorization (Week 9) via Supabase Auth + roles + RLS · controlled form components and React Router (Week 14) · regex-based real-time validation and form parsing (Week 6) · components, state and lifecycle (Weeks 11–12) · custom hooks and Context API session state (Week 13) · responsive grid layouts (Week 2) · PostgreSQL (Week 10). The full concept map is `docs/COURSE_CONCEPT_MAP.md`.

---

*This README is a project introduction, not an implementation specification.*
