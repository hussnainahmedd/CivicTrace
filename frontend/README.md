# Frontend — React

The CivicTrace web interface: what citizens, department officers, and administrators see and use.

> **In development.** The app scaffold (Vite + React + TypeScript + Tailwind CSS) and the login page are built.

## Tech direction (decided)

- **React + Vite + TypeScript** — React confirmed by the project owner (2026-11-11); scaffolded 2026-11-12.
- **Tailwind CSS v4** + the project's own design system, per the approved frontend design decision (2026-11-12) — light civic identity: warm paper, navy ink, teal primary.
- **Supabase** — authentication (Google, email password/OTP, phone OTP) and the PostgreSQL database.
- **MapLibre GL** — the real Islamabad map (OpenStreetMap data, 3D buildings).

## Run it

```bash
npm install
cp .env.example .env   # fill in VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
npm run dev            # http://localhost:5173
```

Without Supabase keys the app runs in a clearly labelled **demo mode**: sign-in is simulated and one-time codes are shown on screen, so every flow can still be demonstrated.

## Deploy (Vercel services)

The whole repo deploys as ONE Vercel project, configured by the `vercel.json` in the repository root: this frontend is the `frontend` service (every path), and the NestJS API is the `backend` service under `/api`. Import the GitHub repo in Vercel at the repo root — no per-folder settings needed.

Environment variables (shared by both services): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`. Do **not** set `VITE_API_BASE_URL` on Vercel — the API is same-origin under `/api` there; that variable exists only for local dev (backend on localhost:3000).

After deploying, register the Vercel URL in Supabase (Authentication → URL Configuration): Site URL + a redirect URL for `/dashboard`.

## Pages

| Route | Page | Status |
|---|---|---|
| `/` | Public landing page (v3) — full-bleed live 3D Islamabad map hero with display type, pin-and-check logo header (Log in / Sign up), rotated departments ticker, simulated live feed, editorial how-it-works, departments index, dark AI band with real metrics, roles, CTA, footer | Built 2026-11-12, rebuilt 2026-11-13 |
| `/login` | Split-screen sign-in — Google · email (password or one-time code) · phone OTP — even 2fr/2fr split with a real 3D Islamabad map panel; the sign-in column is choreographed (spring entrance, live mini 3D map card, ambient contour backdrop, steps ticker) | Built 2026-11-12, redesigned 2026-11-12 |
| `/dashboard` | Citizen dashboard — greeting, real complaint stats (total / in progress / resolved / awaiting verification), My Complaints list with designed empty state, report CTA, verification card. Reads public.complaints via RLS | Built 2026-11-13 |
| `/report` | File a Complaint — photo (optional), title/description validated against migration 002's checks, pin picker on the real map with geolocation start + reverse-geocoded area, category → department shown and editable; submits to public.complaints | Built 2026-11-16 |
| `/complaints/:id` | Complaint tracking — the report's real lifecycle timeline, photo (signed URL), pin and department; RLS keeps it to the owner | Built 2026-11-16 |

## How the folders work

| Folder | What goes there |
|---|---|
| `public/` | Static files served as-is (HTML entry, favicon, manifest). |
| `src/assets/` | Images, icons, and fonts. |
| `src/components/` | Reusable UI pieces shared across pages — layout, common controls, map, complaint, and dashboard pieces. |
| `src/features/` | One folder per feature (auth, complaints, departments, admin, map, notifications, analytics). Each feature holds its own components, hooks, and API calls. |
| `src/pages/` | One folder per screen, grouped by who uses it — public, citizen, department, admin. |
| `src/hooks/` | Shared React hooks. |
| `src/services/` | Code that talks to the backend API. |
| `src/store/` | Shared app state (logged-in user, filters, UI state). |
| `src/routes/` | Page routes and who is allowed to open each page. |
| `src/styles/` | Global styles, theme, colours, and fonts. |
| `src/types/` | Shared TypeScript types. |
| `src/utils/` | Small shared helper functions. |

## Design rules

- Premium SaaS + smart-city + editorial design — professional and human-designed, not a generic government portal or dashboard.
- Physics-based motion (spring, inertia, smooth interpolation) — purposeful, never excessive.
- Dedicated experiences for desktop, laptop, tablet, and mobile — not just a scaled-down desktop page.
- Accessible: semantic HTML, keyboard navigation, visible focus states, screen-reader support, proper contrast, reduced-motion support.
