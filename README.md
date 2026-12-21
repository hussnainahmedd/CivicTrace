# CivicTrace

**Live demo:** https://civictrace-taupe.vercel.app

CivicTrace is a civic complaint platform for Islamabad. Citizens report problems with a photo and a pin on a real map, AI suggests the right category and department, officers work the report through to resolution, and citizens verify whether the fix actually happened. Every step of a complaint's journey is recorded and visible — reporting, classification, assignment, resolution, and verification.

## Features

### For citizens

- **Report with a photo and a map pin** — pick the exact location on a real Islamabad map, add a photo, title, and description. The area is filled in automatically from the map and stays editable.
- **AI-assisted classification** — the photo is read by trained computer-vision models, which suggest a category and department. The suggestion is exactly that: a suggestion. The citizen's own category stands until they choose to apply it.
- **Track every report** — a full lifecycle timeline (Submitted → AI Analysed → Reviewed → Assigned → In Progress → Resolved → Verified), with the photo, location, and status history.
- **Verify the fix** — once a report is marked Resolved, the citizen confirms it is actually fixed or sends it back as Reopened.

### For department officers

- **Department queue** — officers see only their own department's reports, newest first, with filters for what needs action.
- **Step-by-step status workflow** — Reviewed → Assigned → In Progress → Resolved, with Reject and Duplicate closing a report from any working stage. Illegal jumps are refused, and concurrent updates cannot overwrite each other.
- **One working view per report** — the citizen's words, photo, map pin, the stored AI analysis (read-only), and the full status history.

### For administrators

- **Admin console (dark operations console)** — a dark ops console on `/admin` only; the rest of the site stays light. The **live map of all reports is the first thing on the page** — a large Islamabad map with every report as a status-coloured pin, filterable by status group (Needs action, In progress, Resolved, Verified, Reopened, Closed), with a detail card when a pin is tapped. The map frames itself on the pins on first load, so reports are visible at any screen width, including phones. A **theme toggle in the topbar** switches the console between the dark look and a bright one (the previous light admin: paper `#f6f8f6`, navy ink, teal primary); the choice is remembered across reloads and defaults to dark. Every text on the console passes WCAG AA contrast in both themes, checked in a real browser at desktop, tablet and phone widths.
- **Circular gauges** — resolution rate, citizen verification rate, and average time to resolution as Haulix-style radial gauges (inline SVG, no chart library). Resolution rate is (Resolved + Verified) ÷ all reports; verification rate is Verified ÷ (Verified + Resolved awaiting verification); time-to-resolved is shown against a 72-hour service target.
- **Console numbers** — platform totals, reports by department and category, average time to resolution, hotspot areas, and the latest reports.
- **User management (full CRUD)** — create officer and admin accounts, change roles and departments, and delete accounts. Deleting an account also removes its reports and photos. Self-deletion and deleting the last admin are refused. Create/save/delete confirmations appear inside the User management section, so the page never jumps back to the top after an action.
- **Live public map** — every report as a status-coloured pin on the Islamabad map, filterable by category and status. The public feed exposes only location, category, status, and date — never who reported it.
- **Micro-interactions** — ten small hover/selection effects shared across the site as reusable CSS utilities (`frontend/src/styles/index.css`, markup helpers in `frontend/src/components/common/micro.tsx`): arrow relay on primary CTAs, letter roll on the wordmark and nav, square fill on icon tiles and the admin theme toggle, tracing outline + lift-and-tilt on cards, closing brackets on nav links and eyebrow labels, the OTP send button morphing to a checked **Sent** state after a real send, a selection hop on filter chips and tabs, the FAQ plus rotating into a cross, and a pen-stroke underline on text links and heading accents. Focus-visible mirrors hover, `prefers-reduced-motion` stills them, and the admin effects follow the console accent so they stay visible in both admin themes.

## How a complaint flows

```
Submitted → AI Analysed → Reviewed → Assigned → In Progress → Resolved → Verified
```

Off-path states — Rejected, Reopened, Duplicate, Under Review — are shown as what they are. Every status change is written to an audit history table, whoever made it.

## AI models

Two YOLO11n models, trained on Kaggle and deployed as exported ONNX files. Both run in a small Python service; the backend calls it, turns detections into a suggestion, and stores the result on the complaint.

| Model | Dataset | Classes | mAP50 |
| --- | --- | --- | --- |
| Road damage | RDD2022 | Pothole, longitudinal crack, transverse crack, alligator crack | **0.4599** |
| Litter | TACO | Bottle, Can, Paper, Plastic bag / wrapper, Cup, Carton | **0.5234** |

**Decision rule.** A suggestion needs the winning model at 35% confidence or above, with a clear margin. When both models fire close together (within 10 points), the result is stored as *uncertain* with no suggestion — the card says "Too close to call — the officer decides." A lone winner at 60% or above is labelled strong; anything lower is moderate. Below the bar, the card says so honestly and suggests nothing.

**Honest limits.** These scores are measured on the international training datasets, not on Islamabad photographs — international accuracy is never presented as local accuracy. On the India-only validation subset (the closest available proxy for Islamabad conditions), the road model scores mAP50 0.2664. A local Islamabad photo set for evaluation and fine-tuning is future work.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React + Vite + TypeScript + Tailwind CSS, MapLibre (OpenStreetMap data) |
| Backend | NestJS (Node.js), REST API under `/api` |
| AI service | Python + FastAPI + ONNX Runtime (no torch at runtime) |
| Database & Auth | Supabase — PostgreSQL, Supabase Auth, Storage |
| Hosting | Vercel (frontend), Render (backend + AI service) |

Auth: Google, email + password, and email one-time code. Sessions live in `sessionStorage`, so closing the tab signs the user out. Officers and admins never sign up publicly — an admin creates their accounts. GitHub login is deliberately not offered.

**Direct role landing, even while the backend wakes:** the last confirmed role is kept as a per-user routing hint (`localStorage`, keyed by user id), so a returning admin lands straight on `/admin` and a returning officer on `/officer` without waiting for the sleeping Render backend to answer — the fresh role is then revalidated in the background and the route corrected if it changed. The hint is routing only, never authorization: every API call stays backend-guarded. The landing and login pages also fire a one-time health ping so the backend starts waking while the user signs in, and a first-ever sign-in on a new browser retries the role read with backoff (up to ~90 s on the routing shell) instead of falling back to the citizen dashboard.

## Departments

Complaints route to one of ten proposed departments. These are platform department names, **not official Islamabad government department names**:

Roads & Infrastructure · Electrical & Streetlight · Waste Management · Water Supply · Drainage & Sewerage · Parks & Environment · Traffic & Road Safety · Building & Public Property · Sanitation & Public Facilities · Telecommunications & Public Infrastructure

## Project structure

```
CivicTrace/
├── frontend/            # React app (citizen, officer, admin experiences)
│   └── src/
│       ├── components/ features/ pages/
│       ├── hooks/ services/ store/ routes/
│       └── styles/ types/ utils/
├── backend/             # NestJS API
│   └── src/
│       ├── app/ common/ config/ database/
│       └── modules/     # auth, users, departments, complaints, officers,
│                        # notifications, analytics, ai-analysis, uploads, geo
├── ai/                  # Model training, inference, evaluation
│   ├── datasets/        # rdd2022, taco, local-islamabad (notes only)
│   ├── training/        # road-damage, litter
│   ├── inference/ evaluation/ models/ notebooks/
│   └── service/         # FastAPI inference service
├── supabase/            # Database migrations 001–007 (run in the SQL Editor)
│   └── migrations/
└── docs/                # PRD, architecture, API contract, data model,
                         # decisions, roadmap, security, setup
```

## Running locally

### Prerequisites

- Node.js (LTS) and npm
- Python 3.12 (for the AI service)
- A Supabase project (PostgreSQL + Auth + Storage)

### 1. Database

Apply the migrations in `supabase/migrations/` in order (001–007) in the Supabase SQL Editor, and create the private `complaint-photos` Storage bucket as described in migration 003.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in your own values — never commit .env
npm run start:dev
```

Environment variables (names only — see `backend/.env.example`):

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_JWT_SECRET` | Optional legacy JWT fallback |
| `SUPABASE_SERVICE_ROLE_KEY` | Service-role key — enables admin user management |
| `AI_SERVICE_URL` | URL of the Python AI service |
| `AI_SERVICE_TOKEN` | Shared token for the AI service |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `PORT` | API port (default 3000) |

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # fill in your own values — never commit .env
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key |
| `VITE_API_BASE_URL` | Backend origin for local dev (e.g. `http://localhost:3000`) |

### 4. AI service (optional — the app runs without it)

```bash
cd ai/service
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

Set `AI_SERVICE_TOKEN` in its environment to require the shared token on `POST /analyze`. Until the backend has `AI_SERVICE_URL` set, the AI card honestly reports that the service is not connected instead of pretending a photo was analysed.

## Status

Complete and live at https://civictrace-taupe.vercel.app. The full flow is working end to end: citizen reporting and verification, officer queue and status workflow, admin console and user management, live public map, and AI suggestions — tested across the Roads & Infrastructure and Waste Management departments.

**Future work:** phone-number OTP sign-in (the form is built; no SMS provider is connected yet) and fine-tuning the models on locally collected Islamabad photographs.

## Honesty notes

- Demonstration data is clearly labelled **simulated** and is never presented as genuine government records.
- CivicTrace is an **independent platform, not a government service**. It has no government partnership, endorsement, or integration.
- AI output is always presented as a prediction or suggestion, never as a guaranteed conclusion.
- All statistics shown in the product are computed from real records — nothing is fabricated.

## Author

Built by **Hussnain Ahmad**.
