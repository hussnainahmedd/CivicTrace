# CivicTrace — Architecture

> Status: Draft — planning phase. This describes the intended system. Nothing is implemented yet.

## 1. Big picture

```
Citizen / Officer / Admin (browser)
        │  React frontend
        ▼
NestJS API (Node.js)
   ├── Auth, Users, Departments, Complaints, Officers
   ├── Notifications, Analytics, Uploads, Geo
   └── AI-Analysis ──► Python AI service (road damage + litter models)
        │
        ▼
PostgreSQL (+ PostGIS for map data)
```

- **Frontend:** React — citizen, department, and admin experiences in one app, separated by role.
- **Backend:** NestJS (Node.js) — one module per business area, REST API.
- **AI:** Python service — runs the two trained image models and returns predictions with confidence.
- **Database:** PostgreSQL with PostGIS for locations and sectors. Provider not decided yet (Supabase is one candidate).
- **Map:** OpenStreetMap data, rendered with MapLibre / Leaflet.

## 2. Repository structure

```
CivicTrace/
├── README.md            # Project overview (this file's parent)
├── frontend/            # React app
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
├── docs/                # PRD, security, architecture, API, data model, roadmap...
└── .github/             # (planned) workflows and issue templates
```

## 3. How a complaint flows

1. Citizen picks a location on the map, adds a photo and description.
2. Frontend uploads the photo and creates the complaint (`Submitted`).
3. Backend sends the photo to the AI service; the model returns categories + confidence (`AI Analysed`).
4. The complaint is routed to the suggested department (`Reviewed` → `Assigned`).
5. An officer is assigned; work starts (`In Progress`).
6. The officer uploads repair photos and marks it resolved (`Resolved`).
7. The citizen checks the fix and confirms or reopens it (`Verified` / `Reopened`).

Every step writes a history record — who, what, when.

## 4. Module map (backend)

| Module | Owns |
|---|---|
| auth | Login, registration, tokens |
| users | Accounts and profiles |
| departments | Departments and responsibilities |
| complaints | Complaints, status flow, history, verification |
| officers | Officer assignment and field work |
| notifications | Status updates |
| analytics | Statistics from real records |
| ai-analysis | Calls to the Python AI service |
| uploads | Photo storage |
| geo | Locations, sectors, nearby complaints |

## 5. Decisions still open

- Frontend template / build tooling — not selected.
- Database provider — not decided (Supabase is a candidate).
- Backend hosting — Render vs Heroku, not decided.
- Frontend hosting — Vercel is a candidate.
- AI model architecture, training environment, deployment — not decided.
- See `docs/DECISIONS.md` for the full decision log.
