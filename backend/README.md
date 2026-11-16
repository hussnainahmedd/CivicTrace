# Backend — NestJS (Node.js)

The CivicTrace API: rules, data, and database access behind the frontend.

> **In development.** The NestJS app is scaffolded and the auth slice for the login page is built: a guard that verifies Supabase JWTs, and `GET /auth/me` returning the caller's profile and role.

## Tech direction (decided)

- **NestJS on Node.js** — confirmed by the project owner (2026-11-11).
- Database — **Supabase** (PostgreSQL + Auth), decided 2026-11-12. The API verifies Supabase access tokens and reads profiles through Supabase with the caller's own token, so Row Level Security enforces who sees what.
- Backend hosting — **not decided yet** (Render vs Heroku).

## Run it

```bash
npm install
cp .env.example .env   # SUPABASE_URL + SUPABASE_ANON_KEY from the Supabase project
npm run start:dev      # http://localhost:3000
```

## Endpoints so far

| Route | Access | What it returns |
|---|---|---|
| `GET /api/health` | Public | Liveness check |
| `GET /api/auth/me` | Signed-in users only — `SupabaseAuthGuard` verifies the Bearer JWT | The caller's identity + profile, including their role (citizen / officer / admin) |

Boot-tested 2026-11-12 (under the `/api` prefix): `/api/health` answers 200; `/api/auth/me` answers 401 without a token and 401 with an invalid token; the un-prefixed paths answer 404. All routes carry the `/api` prefix. Since 2026-11-16 the backend deploys on **Render** as its own Web Service (build `npm install && npm run build`, start `npm run start:prod`, env `SUPABASE_URL` + `SUPABASE_ANON_KEY`); the frontend on Vercel calls it cross-origin via `VITE_API_BASE_URL`, and this server's CORS allowlist (env `CORS_ORIGINS`) names the frontend's origin. (It originally deployed as a Vercel service, but Vercel Services' beta packaging dropped the function's `node_modules` — see the root README's hosting note.)

## How the folders work

| Folder | What goes there |
|---|---|
| `src/app/` | App module — brings all modules together. |
| `src/common/` | Shared helpers used by every module — decorators, filters (error handling), guards (access rules), interceptors, pipes (input validation), utils. |
| `src/config/` | App settings — environment variables and configuration. |
| `src/database/` | Database setup, `migrations/` (one file per database change), `seeds/` (starter demo data, clearly marked). |
| `src/modules/` | One folder per business area. Each module owns its own code. |
| `src/modules/auth/` | Login, registration, tokens, password rules. |
| `src/modules/users/` | User accounts and profiles. |
| `src/modules/departments/` | Departments and their responsibilities. |
| `src/modules/complaints/` | Complaints — creation, status flow, history, verification. |
| `src/modules/officers/` | Officer assignments and field work. |
| `src/modules/notifications/` | Status updates for citizens and officers. |
| `src/modules/analytics/` | Statistics and reports from real records. |
| `src/modules/ai-analysis/` | Connection to the AI image models — sends photos, receives predictions. |
| `src/modules/uploads/` | Photo uploads and file storage. |
| `src/modules/geo/` | Map data — locations, sectors, nearby complaints. |
| `test/unit/` | Small tests — one module at a time. |
| `test/e2e/` | Full tests — real requests through the whole API. |

## Rules

- Every endpoint validates its input (pipes) and checks who is calling (guards) before doing anything.
- No endpoint returns data a user is not allowed to see — citizens see their own complaints, departments see theirs, admins see all.
- Complaint history is never deleted — status changes are recorded, not overwritten.
- See `docs/SECURITY.md` for the full security rules.
