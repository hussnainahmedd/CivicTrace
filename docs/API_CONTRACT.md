# CivicTrace — API Contract (Planned)

> Status: Draft — planning phase. These endpoints are **planned, not implemented**. Names and shapes may change during development.

Base URL: `/api/v1` (planned). Auth: Bearer token (JWT) on all endpoints except register, login, and public pages.

## Auth

| Method | Endpoint | Who | What it does |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a citizen account |
| POST | `/auth/login` | Public | Log in, get access + refresh tokens |
| POST | `/auth/refresh` | Logged in | Get a new access token |
| POST | `/auth/logout` | Logged in | Revoke the refresh token |
| POST | `/auth/change-password` | Logged in | Change own password |

## Users

| Method | Endpoint | Who | What it does |
|---|---|---|---|
| GET | `/users/me` | Logged in | Own profile |
| PATCH | `/users/me` | Logged in | Update own profile |
| GET | `/users` | Admin | List users |
| PATCH | `/users/:id/role` | Admin | Change a user's role |

## Departments

| Method | Endpoint | Who | What it does |
|---|---|---|---|
| GET | `/departments` | Public | List departments |
| GET | `/departments/:id` | Public | One department |
| POST | `/departments` | Admin | Create a department |
| PATCH | `/departments/:id` | Admin | Update a department |

## Complaints

| Method | Endpoint | Who | What it does |
|---|---|---|---|
| POST | `/complaints` | Citizen | Report a complaint (photo + location + category) |
| GET | `/complaints` | Logged in | List complaints (scoped by role) |
| GET | `/complaints/:id` | Logged in | One complaint with full history |
| GET | `/complaints/:id/timeline` | Logged in | Status history of a complaint |
| PATCH | `/complaints/:id/status` | Officer / Admin | Change status (with comment) |
| POST | `/complaints/:id/verify` | Citizen (owner) | Confirm the fix |
| POST | `/complaints/:id/reopen` | Citizen (owner) | Reopen — fix did not work |
| GET | `/complaints/nearby?lat=&lng=&radius=` | Public | Complaints near a location |

## Officers

| Method | Endpoint | Who | What it does |
|---|---|---|---|
| GET | `/officers/me/tasks` | Officer | My assigned complaints |
| POST | `/complaints/:id/assign` | Department / Admin | Assign to an officer |
| POST | `/complaints/:id/evidence` | Officer | Upload repair photos |

## AI analysis

| Method | Endpoint | Who | What it does |
|---|---|---|---|
| POST | `/ai-analysis/image` | Citizen (via complaint) | Analyse a photo, return categories + confidence |
| GET | `/ai-analysis/:complaintId` | Logged in | Stored prediction for a complaint |

## Uploads, geo, notifications, analytics

| Method | Endpoint | Who | What it does |
|---|---|---|---|
| POST | `/uploads/photo` | Logged in | Upload a complaint / evidence photo |
| GET | `/geo/sectors` | Public | Islamabad sector boundaries |
| GET | `/notifications/me` | Logged in | My notifications |
| GET | `/analytics/overview` | Department / Admin | Counts by status, category, department |
| GET | `/analytics/heatmap` | Department / Admin | Geographic complaint density |

## Common rules

- Success: `2xx` with the requested data. Created: `201`.
- Errors: `400` bad input, `401` not logged in, `403` not allowed, `404` not found (also used when a user asks for something that is not theirs), `500` server error.
- Every response is JSON. Dates are ISO strings.
