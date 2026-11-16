# CivicTrace — Decision Log

> Every decision that matters, with its status. Only the project owner makes or changes these decisions.

## Decided

| Date | Decision |
|---|---|
| 2026-11-10 | Project: Smart Islamabad Civic Intelligence and Accountability Platform, individual BSCS semester project. |
| 2026-11-10 | Status: Planning / Pre-Development. No development until the owner explicitly starts it. |
| 2026-11-10 | Private GitHub repository `hussnainahmedd/CivicTrace`. |
| 2026-11-10 | 10 proposed departments (proposal only — not official government names, not final). |
| 2026-11-10 | Two planned AI models: road damage (RDD2022) and litter (TACO), genuinely trained and evaluated on local Islamabad photos. |
| 2026-11-10 | Real Islamabad map (OpenStreetMap / MapLibre / Leaflet / PostGIS). |
| 2026-11-10 | Demo data must be clearly labelled simulated, never presented as genuine government records. No fake partnerships, stats, or testimonials. |
| 2026-11-11 | Tech stack: **React** frontend, **NestJS (Node.js)** backend. |
| 2026-11-11 | Full project structure created (frontend, backend, AI, docs) — structure only, no code. |
| 2026-11-12 | Frontend design decided: shadcn-style design system with the light civic identity (warm paper, navy ink, teal primary); page-by-page design map chosen from Dribbble references and the owner's inspiration pack; hero is a real 3D MapLibre Islamabad map. |
| 2026-11-12 | AI models trained on Kaggle: road damage YOLO11n (RDD2022 all countries; mAP50 0.4599 full validation, 0.2664 India-only) and litter YOLO11n (TACO narrowed to 6 classes; mAP50 0.5234). Weights live in `ai/models/`. |
| 2026-11-12 | Course alignment: the build deliberately uses concepts from the Full Stack Web Development course outline (map in `docs/COURSE_CONCEPT_MAP.md`). |
| 2026-11-12 | **Development started** — owner's go-ahead; first page built is the login page. |
| 2026-11-12 | **Database provider: Supabase** (PostgreSQL + Supabase Auth) — the owner created the CivicTrace Supabase project. The database is built page-by-page alongside the frontend; migrations live in `supabase/migrations/`. |
| 2026-11-12 | Login methods: Google + email (password OR one-time code) + phone number with OTP. GitHub login explicitly excluded — the platform serves citizens, not only students and coders. Officers/admins sign in with admin-issued email + password. |
| 2026-11-12 | Standing rule: the README is updated with every commit, so it grows along with the features. |
| 2026-11-12 | Login stack architecture: Supabase Auth issues the session (frontend); the NestJS API verifies the JWT with a guard and serves the profile/role; profiles + RLS live in Supabase Postgres. Successful login lands on the empty `/dashboard` page, where the citizen dashboard is built next. |
| 2026-11-12 | **Frontend hosting: Vercel** — the owner deploys the frontend there and registers the Vercel URL in Supabase (Site URL + redirect URLs), keeping localhost for development. |
| 2026-11-12 | **Deployment shape: Vercel services** — one Vercel project for the whole repo (root `vercel.json`): `frontend` service (Vite) on every path, `backend` service (NestJS) under `/api`. This also settles backend hosting (Vercel, not Render/Heroku). No service bindings — the browser calls the API over the public `/api` route; no service calls another server-side. The API uses a global `/api` prefix locally too, so paths agree everywhere. |
| 2026-11-12 | **Login is live** — Google, email + password and email one-time code all tested working on the Vercel deployment against the real Supabase project. Code emails send through Gmail SMTP on port 465 (587 stalled with 504 timeouts); the project's Email OTP length is set to 6 to match the page's 6-digit code input (the project's 8-digit default was the root cause of "invalid code" reports). |
| 2026-11-12 | **Phone OTP — pending by decision:** Twilio free trials are unavailable in Pakistan, so no SMS provider is connected yet. The phone form is built and activates unchanged once a provider (paid Twilio, Vonage, …) is connected. |
| 2026-11-12 | **Login page redesign:** the sign-in column is fully choreographed — spring entrance cascade, a live mini 3D map card inside the column, Margalla-contour backdrop with a pointer glow, the form lifted into a card, and a cycling Report → Track → Verify ticker — within the same locked design system. |
| 2026-11-12 | **Login layout: even 2fr / 2fr split** between the sign-in column and the map panel (owner's direction). **Blank-map bug fixed:** MapLibre's stylesheet sets `.maplibregl-map { position: relative }` and imports after Tailwind, which defeats a Tailwind `absolute inset-0` map container and collapses it to zero height (canvas falls back to 300px, nothing ever paints, no error anywhere). Map containers now size with `h-full w-full`; root cause proven by local replication against a mirrored tile server. |
| 2026-11-12 | **Landing page built** (owner's direction): the public face at `/`, with the product flow **landing → login → dashboard**. Zevqyn-style header carries **Log in / Sign up** top-right (becomes "Open dashboard" when signed in). The hero is a real interactive 3D Islamabad map that rotates slowly until the visitor grabs it; example pins are labelled simulated on the map itself. Sections: departments marquee, Report → Track → Verify, the ten proposed departments, the two trained AI models with their real metrics (0.46 / 0.52 mAP50), roles, CTA band, honest demo footer. |
| 2026-11-13 | **Frontend template locked: A — Vite + React + TypeScript + Tailwind + shadcn/ui** (owner's tap). This is the stack the login and landing pages already run on, so no re-scaffold is needed; TailAdmin (B) and bare Vite (C) were considered and closed. |
| 2026-11-13 | **Landing page rebuilt (v3)** after the owner judged v1/v2 as looking "made by AI": the hero is the live map itself (full-bleed), display type pairs a heavy grotesque with Fraunces serif italics, a rotated ink ticker cuts across the page, steps and departments became editorial index rows (no card grids), a simulated live-activity feed rotates real-looking reports, and a film-grain overlay textures the page. Same tokens, same honest-data rules. |
| 2026-11-13 | **Live user location on maps** (owner's direction): the landing hero map and the login side map request the browser's geolocation once; on allow, the map flies to the visitor with a pulsing "You are here" dot — on denial or unavailability the Islamabad view simply stays. |
| 2026-11-13 | **Logo designed**: a location pin whose centre is a bold check — "it happened here" + "the fix was verified" — in brand teal. It ships in the header (landing + login), as `public/favicon.svg` for the browser tab, plus PNG fallbacks (32px favicon, 180px apple-touch-icon). |
| 2026-11-13 | **Citizen dashboard built** into the formerly empty `/dashboard`: real per-citizen stats + My Complaints from `public.complaints` (migration 002, RLS own-rows only), designed loading / empty / database-pending states — no invented data. `/report` added as an honest placeholder; the complaint form is the next page. |
| 2026-11-16 | **Report form — four build decisions locked** (owner: "go with recommended", per `docs/REPORT_FORM_PLAN.md`): (1) photo storage = a Supabase Storage bucket `complaint-photos` the owner creates in his dashboard; (2) the AI suggestion card is **Phase B** — after the deployed `/api` 500 is fixed, so v1 ships the working form with no fake suggestion; (3) category→department map confirmed — litter + waste_management both → Waste Management, `other` → Roads & Infrastructure fallback with the department left editable; (4) after submitting, the citizen lands on the new complaint's tracking detail page. Build starts on the owner's go. |
| 2026-11-16 | **Report form + tracking page built** (owner's go, same day): `/report` is the real form — optional photo, real-time validation mirroring migration 002, a MapLibre pin picker that starts at the citizen's own location (area pre-filled by OpenStreetMap reverse geocoding, editable), category → department shown and editable, honest submit states. Submit writes a `submitted` row to `public.complaints` and lands on `/complaints/:id`, the tracking page with the real lifecycle timeline; dashboard rows link to it. Photo storage is **migration 003** (private `complaint-photos` bucket, per-citizen folders) — the owner runs it in the SQL Editor; until then photo upload reports itself unavailable and text + pin filing still works. |
| 2026-11-16 | **Backend hosting moved: Vercel Services → Render** (owner's decision, superseding the 2026-11-12 Vercel-services row for the backend). Root cause of the standing `/api` 500, confirmed from the owner's Vercel runtime log: the deployed function bundle held the entry file but **no `node_modules`** — `Cannot find module '@nestjs/common'`, require stack only `/var/task/main.js`. The backend's `package.json` was verified correct; pinning the service's install/build commands in `vercel.json` (commit `df9ef8ff`) did not cure the beta packaging. The backend now deploys as a **Render Web Service** (root `backend`, build `npm install && npm run build`, start `npm run start:prod`); Vercel keeps only the frontend, the browser calls Render cross-origin via `VITE_API_BASE_URL`, and the backend's CORS allowlist (`CORS_ORIGINS`, default Vercel origin + localhost) names the frontend origin. |
| 2026-11-16 | **Daily-build directive + Day 1 (owner's standing instruction):** one complete page per day (frontend + backend together, 10+ commits/day) in the order recorded in `docs/BUILD_ROADMAP.md`, until the owner says stop; migrations are handed to the owner in chat, he runs them at night, live verification follows his confirmation. Day 1 = **officer foundation**: migration 004 (profiles.department + officer/admin RLS + status-history trigger + SQL-Editor promotion fix), `GET /api/officer/queue`, the `/officer` queue page, officer post-login routing. |

## Pending (owner decides — do not choose alone)

| Decision | Options on the table |
|---|---|
| Final architecture | Follows the decisions above |
| AI deployment strategy | Not decided |
| Number of Islamabad sectors in v1 | Not decided |
| Development roadmap dates | Owner sets the schedule when development starts |

## How to record a new decision

Add a row to the right table with the date, the decision, and the reason in one line. Move it to "Decided" only after the owner confirms it.
