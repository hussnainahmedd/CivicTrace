# Frontend — React

The CivicTrace web interface: what citizens, department officers, and administrators see and use.

> Structure only — no code here yet. The React app will be built in this folder once development starts.

## Tech direction (decided)

- **React** — confirmed by the project owner (2026-11-11).
- Build tool and UI template — **not selected yet**. No template will be installed until the owner chooses one.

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
