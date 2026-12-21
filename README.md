<div align="center">

# CivicTrace

### Smart Islamabad Civic Intelligence and Accountability Platform

**Citizens report city problems with a photo and a map pin. AI suggests the right department.
Officers fix it. Citizens verify the fix — and every step is public.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-civictrace--taupe.vercel.app-087E78?style=for-the-badge&logo=vercel&logoColor=white)](https://civictrace-taupe.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-hussnainahmedd%2FCivicTrace-172B3A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/hussnainahmedd/CivicTrace)

[![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![NestJS](https://img.shields.io/badge/NestJS_11-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Python](https://img.shields.io/badge/Python_3.12-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org)
[![YOLO11n](https://img.shields.io/badge/YOLO11n-Ultralytics-111F68?style=flat-square)](https://docs.ultralytics.com/models/yolo11)
[![ONNX](https://img.shields.io/badge/ONNX_Runtime-005CED?style=flat-square&logo=onnx&logoColor=white)](https://onnxruntime.ai)

<img src="docs/screenshots/home.jpg" alt="CivicTrace home page with the live Islamabad map" width="920">

**[Open the live website →](https://civictrace-taupe.vercel.app)** &nbsp;·&nbsp; **[Live public map →](https://civictrace-taupe.vercel.app/map)** &nbsp;·&nbsp; **[AI models →](https://civictrace-taupe.vercel.app/ai)**

</div>

---

## What is CivicTrace?

| The problem | The CivicTrace answer |
| --- | --- |
| Civic problems in Islamabad — broken roads, garbage, dead streetlights — are reported informally and disappear. | Report with a **photo + pin** on the real map, in under a minute. |
| Complaints reach the wrong department, or no department at all. | **AI reads the photo** and suggests the category and department. |
| Nobody can see what stage a complaint reached. | A **public timeline** follows every report from submission to verification. |
| “Resolved” is claimed, never checked. | The **citizen verifies** the fix — or sends it back as **Reopened**. |

CivicTrace is a complete, live, three-role platform: **citizens** report and verify, **department officers** work only their own department's queue, and **admins** run a map-first operations console with live gauges, analytics, and user management.

## Key features

| | Feature | What it does |
| --- | --- | --- |
| 📍 | **Photo + pin reporting** | Exact location on a real Islamabad map (MapLibre / OpenStreetMap), area auto-filled by reverse geocoding and kept editable. |
| 🤖 | **AI suggestion** | Two trained YOLO11n models read the photo and suggest category + department. Suggestion only — the human always decides. |
| 🗺️ | **Live public map** | Every report as a status-coloured pin, filterable by category and status. Only 7 privacy-safe fields are public — never who reported it. |
| 🧑‍💼 | **Officer queue** | Each department sees only its own reports, with photo, AI result, and full history in one working view. |
| ✅ | **Citizen verification** | Once resolved, the citizen confirms the fix or reopens the report. Illegal status jumps are refused by the backend (HTTP 409). |
| 🖥️ | **Admin console** | Map-first dark operations console with circular gauges, analytics, hotspot areas, and full user management. Dark/bright themes, WCAG AA contrast in both. |
| 🔐 | **One login, role routing** | Google, email + password, or email OTP. Returning admins/officers land directly on their console — even while the backend is waking up. |
| ✨ | **Micro-interactions** | Ten small hover/selection effects shared across the site; focus-visible mirrors hover and `prefers-reduced-motion` stills them. |

## How it works

1. **Report** — a citizen uploads a photo and drops a pin on the map.
2. **AI suggests** — the models classify the photo and suggest the category and department.
3. **Officer fixes** — the right department reviews, assigns, works, and resolves the report.
4. **Citizen verifies** — the citizen confirms the fix, or the report is reopened.

```mermaid
flowchart LR
    A([Submitted]) --> B([AI Analysed]) --> C([Reviewed]) --> D([Assigned])
    D --> E([In Progress]) --> F([Resolved]) --> G([Verified])
    F -. citizen disputes .-> H([Reopened]) --> C
    C -.-> I([Rejected])
    C -.-> J([Duplicate])
```

Every status change is written to an audit history table automatically by a database trigger — whoever made it. Off-path states (**Rejected, Reopened, Duplicate, Under Review**) are shown as what they are.

## Architecture

```mermaid
flowchart TB
    subgraph Users
        CIT[Citizen]
        OFF[Department Officer]
        ADM[Admin]
    end
    FE[React + Vite + TypeScript<br/>Vercel]
    BE[NestJS API · /api<br/>Render]
    AI[FastAPI AI service<br/>Render]
    ONNX[2 × YOLO11n ONNX models<br/>road damage · litter]
    DB[(Supabase<br/>PostgreSQL · Auth · Storage)]

    CIT --> FE
    OFF --> FE
    ADM --> FE
    FE -->|REST + JWT| BE
    FE -->|citizen CRUD under RLS| DB
    BE -->|role-guarded queries| DB
    BE -->|photo analysis| AI
    AI --> ONNX
```

| Layer | Technology | Hosting |
| --- | --- | --- |
| Frontend | React 19 + Vite + TypeScript + Tailwind CSS 4, MapLibre GL | [Vercel](https://civictrace-taupe.vercel.app) |
| Backend | NestJS 11 (Node.js), REST API under `/api`, JWT guard | [Render](https://civictrace-backend.onrender.com/api/health) |
| AI service | Python 3.12 + FastAPI + ONNX Runtime (no torch at runtime) | [Render](https://civictrace-r6uj.onrender.com/health) |
| Database & Auth | Supabase — PostgreSQL, Supabase Auth, private Storage bucket | Supabase |

## Artificial intelligence

Two YOLO11n detectors, fine-tuned on Kaggle and deployed as exported ONNX files in a small Python service. Road damage and litter are the two problems a photo can actually decide — so those are the two models trained.

| Model | Dataset | Classes | Precision | Recall | mAP50 | mAP50-95 |
| --- | --- | --- | --- | --- | --- | --- |
| **Road damage** | RDD2022 | Pothole, longitudinal crack, transverse crack, alligator crack | 0.531 | 0.450 | **0.4599** | 0.2195 |
| **Litter** | TACO | Bottle, can, paper, plastic bag / wrapper, cup, carton | 0.656 | 0.494 | **0.5234** | 0.3911 |

**Decision rules — honest by design:**

- **0.35 bar** — a suggestion needs the winning model at 35% confidence or above.
- **Uncertain is a valid answer** — if both models fire close together (within 10 points), no suggestion is shown: *“Too close to call — the officer decides.”*
- **Strong vs moderate** — a lone winner at 60%+ is labelled strong; below that, moderate.
- **Suggestion only** — AI never forces a category. The citizen's or officer's decision always stands.

**Honest limits:** these scores are measured on the international training datasets, not on Islamabad photographs — international accuracy is never presented as local accuracy. On the India-only validation subset (the closest available proxy), the road model scores mAP50 0.2664. Fine-tuning on locally collected Islamabad photos is future work.

## Roles

| Role | Experience | Account created by |
| --- | --- | --- |
| **Citizen** | Dashboard — own reports, stats, tracking, verification | Public sign-up |
| **Officer** | Queue — only their department's reports, photo + AI result, status workflow | Admin only, with department assigned |
| **Admin** | Console — live map, gauges, analytics, create / edit / delete users | Admin only |

There is deliberately **no “sign up as officer”** option, and GitHub login is not offered. Roles cannot be self-claimed: the database profile is the only source of truth, never JWT claims or user metadata.

## Departments & categories

Complaints route to one of **ten proposed departments** (CivicTrace's own routing names — **not official government department names**):

> Roads & Infrastructure · Electrical & Streetlight · Waste Management · Water Supply · Drainage & Sewerage · Parks & Environment · Traffic & Road Safety · Building & Public Property · Sanitation & Public Facilities · Telecommunications & Public Infrastructure

**12 report categories** map onto them: road damage, streetlight, litter, waste management, water supply, drainage/sewerage, parks/environment, traffic safety, building/property, sanitation, telecom infrastructure, and other.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/live-map.jpg" alt="Public live map"><br><sub><b>Live public map</b> — status-coloured pins, category/status filters, legend.</sub></td>
    <td width="50%"><img src="docs/screenshots/admin-console.jpg" alt="Admin console"><br><sub><b>Admin console</b> — map first, filter chips, KPI cards, circular gauges.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/complaint-tracking.jpg" alt="Complaint tracking with AI suggestion"><br><sub><b>Complaint tracking</b> — AI suggestion card, public timeline, report photo.</sub></td>
    <td width="50%"><img src="docs/screenshots/home.jpg" alt="Home page"><br><sub><b>Home</b> — live Islamabad map hero with simulated example pins, clearly labelled.</sub></td>
  </tr>
</table>

## Security & privacy

- **Row Level Security everywhere** — citizens read only their own reports; officers only their department's; the public map view exposes only **7 safe fields** (id, category, status, coordinates, area, date).
- **Private photo bucket** — complaint photos live in a private Supabase Storage bucket, served through signed URLs; officers can read photos only for their department's complaints.
- **Backend-guarded APIs** — every privileged endpoint checks the caller's role server-side; a routing hint in the browser is never treated as authorization.
- **Admin-issued accounts** — officer/admin accounts are created by an admin; self-deletion and deleting the last admin are refused.
- **Sessions in `sessionStorage`** — closing the tab signs the user out. Passwords require 8+ characters with lowercase, uppercase, and a digit.
- **No secrets in this repo** — environment files are never committed; only `.env.example` templates with variable names.

## API overview

All backend routes live under `/api`. Citizen complaint create/list/detail go directly to Supabase under Row Level Security by design.

| Method | Endpoint | Who | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Backend health |
| GET | `/api/auth/me` | Signed in | Own profile + role |
| GET | `/api/map/complaints` | Public | Privacy-safe public map feed |
| POST | `/api/complaints/:id/verification` | Citizen (owner) | Confirm the fix, or reopen |
| GET | `/api/officer/queue` | Officer | Own department's queue |
| GET | `/api/officer/complaints/:id` | Officer | One report with photo + AI result |
| PATCH | `/api/officer/complaints/:id/status` | Officer | Step-by-step status change (409 on illegal jump) |
| GET | `/api/ai/status` | Signed in | AI service + model status |
| POST | `/api/ai/analyze/:id` | Citizen (owner) | Analyse the report photo, store suggestion |
| GET | `/api/admin/overview` | Admin | Totals, breakdowns, gauges data, hotspots |
| GET / POST | `/api/admin/users` | Admin | List / create users |
| PATCH / DELETE | `/api/admin/users/:id` | Admin | Edit role/department / delete account + reports + photos |

## Repository structure

```text
CivicTrace/
├── frontend/            # React app — citizen, officer, admin, public pages
│   └── src/             # components · features · pages · services · styles
├── backend/             # NestJS API (auth, officer, admin, ai-analysis, complaints)
│   └── src/modules/
├── ai/                  # Model training, evaluation, datasets, FastAPI service
│   ├── training/        # road-damage (RDD2022) · litter (TACO)
│   ├── models/          # exported ONNX models
│   └── service/         # FastAPI inference service
├── supabase/migrations/ # 7 versioned SQL migrations (001–007)
└── docs/                # API contract, data model, security, decisions, screenshots
```

## Getting started

**Prerequisites:** Node.js (LTS) + npm, Python 3.12 (AI service), and a Supabase project.

**1. Database** — apply the 7 migrations in `supabase/migrations/` in order (001–007) in the Supabase SQL Editor, including the private `complaint-photos` Storage bucket from migration 003.

**2. Backend**

```bash
cd backend
npm install
cp .env.example .env   # fill in your own values — never commit .env
npm run start:dev
```

Variables (names only): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET` (optional), `SUPABASE_SERVICE_ROLE_KEY` (admin user management), `AI_SERVICE_URL`, `AI_SERVICE_TOKEN`, `CORS_ORIGINS`, `PORT`.

**3. Frontend**

```bash
cd frontend
npm install
cp .env.example .env   # fill in your own values — never commit .env
npm run dev
```

Variables (names only): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`.

**4. AI service** (optional — the app runs honestly without it)

```bash
cd ai/service
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

## Testing

The live system was retested end to end on **20 December 2026 — 12/12 checks passed**: all public routes, backend and AI health (both models loaded), public-map privacy fields, sign-up, photo upload, AI analysis (alligator crack detected at 83% confidence, correctly routed to Roads & Infrastructure), role guards (citizen tokens refused on officer/admin APIs), negative cases (409/400/403 where expected), weak-password rejection, and photo privacy (owner signed URL works, unauthenticated access refused).

## Roadmap

- 📱 Phone-number OTP sign-in (form built; SMS provider pending)
- 📸 Collect local Islamabad photos and fine-tune both models on them
- 🗑️ A third model: garbage-dump detection for Waste Management
- 🔔 Notifications when a report changes status

## Author

**Hussnain Ahmad** — BSCS, Air University, Islamabad

[![GitHub](https://img.shields.io/badge/GitHub-hussnainahmedd-172B3A?style=flat-square&logo=github&logoColor=white)](https://github.com/hussnainahmedd)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-hussnainn-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/hussnainn)
[![Portfolio](https://img.shields.io/badge/Portfolio-hussnainportfolio.vercel.app-087E78?style=flat-square&logo=vercel&logoColor=white)](https://hussnainportfolio.vercel.app)

---

<div align="center">

**CivicTrace is an independent platform, not a government service.**
It has no government partnership, endorsement, or integration.
Demonstration data is clearly labelled **simulated** and is never presented as genuine government records.
Department names are CivicTrace's own proposed routing, not official bodies.
AI output is always a prediction or suggestion, never a guaranteed conclusion.
All statistics in the product are computed from real records — nothing is fabricated.

**[civictrace-taupe.vercel.app](https://civictrace-taupe.vercel.app)** — report it, track it, verify it.

</div>
