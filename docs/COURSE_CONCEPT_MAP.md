# CivicTrace — Course Concept Map

How the Full Stack Web Development course outline (Air University, 15 weeks)
maps onto CivicTrace, so the project demonstrably uses what the course teaches.
Stack: React (Vite) frontend + NestJS/Node.js backend + PostgreSQL (TypeORM).

## Week 1 — Full Stack overview, Agile
- Roles of HTML/CSS/JS, Node, React, NestJS: the whole architecture.
- Agile/Scrum + RUP: build runs in small sprints with meaningful GitHub
  commits; process documented in the repo docs.

## Week 2 — Responsive framework & advanced styling
- Display/position, responsive design, grid system: every page layout —
  landing grid, dashboard grids, map + panel layouts, mobile/tablet views.
- Implemented with Tailwind CSS utilities + CSS grid (the outline names
  Bootstrap; the same styling concepts are used, via Tailwind).

## Week 3–4 — JavaScript essentials
- Scope, hoisting, conditions, operators, objects, loops (for..in/of,
  forEach), array methods (map/filter/reduce/find), functions: the everyday
  language of the complaint lists, filters, status logic and analytics
  calculations on both frontend and backend.

## Week 5 — ES6 + async
- Classes, arrow functions, destructuring, ternary, spread/rest, modules:
  used throughout the codebase.
- Callbacks, promises, async/await: every API call, photo upload, AI
  analysis request and map data load.

## Week 6 — DOM, events, JSON, forms parsing
- DOM manipulation & event handling: map interactions, filter chips,
  timeline updates, form interactions.
- JSON: every frontend↔backend payload.
- Forms parsing (basic + advanced): the complaint form — controlled parsing,
  file (photo) parsing, and **regex-based real-time validation** (phone,
  email, CNIC-style patterns, description rules) with inline error states.

## Week 7 — Node.js essentials
- Node modules, Events module & EventEmitter: complaint status changes emit
  events (submitted → assigned → resolved) that drive notifications.
- Reading/writing files: photo evidence upload and storage, resolution
  proof files.
- REST anatomy + Postman: the full API is REST and tested with Postman
  collections (Newman runs like the lab work).

## Week 8 — NestJS essentials
- Dependency Injection (services, providers, injection tokens): AuthService,
  ComplaintsService, DepartmentsService, AiAnalysisService, etc.
- Request lifecycle: documented per endpoint.

## Week 9 — DTOs, security, middleware/guards/pipes/interceptors
- DTOs + ValidationPipe (class-validator/class-transformer): every request
  body — CreateComplaintDto, RegisterDto (with @Matches regex rules),
  UpdateStatusDto.
- Security fundamentals: input validation, JWT authentication, role-based
  authorization (citizen / officer / admin).
- Middleware: request-id + logging. Guards: JwtAuthGuard, RolesGuard.
  Pipes: ValidationPipe, ParseUUIDPipe, custom pipes. Interceptors:
  response transform + logging.

## Week 10 — Databases
- PostgreSQL as the RDBMS; MongoDB vs PostgreSQL comparison documented in
  docs/DECISIONS.md (why relational fits complaints/users/departments).
- TypeORM entities with relationships: User, Department, Complaint,
  ComplaintStatusHistory, Photo/Evidence, Notification — OneToMany /
  ManyToOne via repositories.

## Week 11 — React essentials
- JSX, components, state & props, rendering data, CSS classes: every page
  is built from components (ComplaintCard, StatusPill, Timeline, MapView).

## Week 12 — React state, lifecycle, reusable components, external APIs
- Component state & lifecycle (useEffect): live complaint tracking polls /
  refreshes status; reusable components across citizen/officer/admin;
  external APIs: OpenStreetMap/MapLibre tiles + the AI model endpoints.

## Week 13 — Hooks, custom hooks, Context API
- Custom hooks: useComplaints, useAuth, useMapFilters, useDebounce (search).
- Context API: AuthContext (session + role), ThemeContext, ComplaintContext
  where shared state is needed.

## Week 14 — Forms, Router, REST integration
- Controlled form components: complaint form, login/register, officer
  status-update form — all with real-time regex validation.
- React Router: protected routes per role (/app, /department, /admin),
  route guards on the client mirroring backend Guards.
- Frontend↔backend communication purely over REST APIs.

## Week 15 — DevOps
- GitHub Actions CI/CD: lint + typecheck + build on every push; deploy
  pipeline for frontend (Vercel) and backend.
- Docker (intro level): Dockerfile for the NestJS backend and the frontend
  build; production optimization (code splitting, lazy map loading).

## Deliberate non-uses (honest notes)
- Next.js is named in Week 1, but the decided stack is a React SPA + NestJS
  API; the framework-role concepts are covered by that split.
- Bootstrap is named in Week 2; its concepts (responsive design, grid,
  display/position utilities) are implemented via Tailwind CSS instead.
