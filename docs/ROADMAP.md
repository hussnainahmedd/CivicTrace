# CivicTrace — Roadmap

> Status: Draft — planning phase. Phases are in order; dates are set by the project owner when development starts. Nothing after Phase 0 has started.

## Phase 0 — Setup (done)

- [x] Project vision documented
- [x] Private GitHub repository created
- [x] Initial README written
- [x] Full project structure created (frontend, backend, AI, docs) — no code yet
- [x] Project documents written (PRD, security, architecture, API contract, data model, roadmap, demo guide, decisions)

## Phase 1 — Foundation

- [ ] Choose frontend template and build tooling
- [ ] Choose database provider and backend hosting
- [ ] Set up the React app shell (routing, layout, auth pages)
- [ ] Set up the NestJS app shell (config, database connection, auth module)
- [ ] Create the database from the data model (migrations)

## Phase 2 — Complaints core

- [ ] Citizen registration and login
- [ ] Report a complaint with photo + map location
- [ ] Complaint list, detail page, and status timeline
- [ ] Department review, assignment, and status updates
- [ ] Officer task list and evidence upload
- [ ] Citizen verification / reopen

## Phase 3 — Map

- [ ] Real Islamabad map with complaint markers
- [ ] Marker clustering and filters (category, department, status)
- [ ] Click a marker to open the complaint
- [ ] Sector boundaries and sector statistics

## Phase 4 — AI models

- [ ] Obtain RDD2022 and TACO datasets
- [ ] Train the road damage model
- [ ] Train the litter model
- [ ] Evaluate both models on local Islamabad photos
- [ ] Connect the models to the backend (AI-analysis module)
- [ ] Show predictions with confidence in the complaint flow

## Phase 5 — Analytics, polish, demo

- [ ] Department and admin dashboards with real statistics
- [ ] Notifications on status changes
- [ ] Heatmaps and geographic analytics
- [ ] Accessibility and mobile pass
- [ ] Demo data set, clearly labelled as simulated
- [ ] Final demonstration rehearsal (see `DEMO_GUIDE.md`)

## Phase 6 — Deployment

- [ ] Deploy frontend and backend
- [ ] Final end-to-end test on the live deployment
- [ ] Semester submission and presentation
