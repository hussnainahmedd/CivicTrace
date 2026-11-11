# Backend — NestJS (Node.js)

The CivicTrace API: rules, data, and database access behind the frontend.

> Structure only — no code here yet. The NestJS app will be built in this folder once development starts.

## Tech direction (decided)

- **NestJS on Node.js** — confirmed by the project owner (2026-11-11).
- Database provider — **not decided yet** (Supabase is one candidate; other PostgreSQL options may be evaluated).
- Backend hosting — **not decided yet** (Render vs Heroku).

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
