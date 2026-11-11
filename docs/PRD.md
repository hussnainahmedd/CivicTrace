# CivicTrace — Product Requirements Document (PRD)

> Status: Draft — planning phase. Nothing in this document is implemented yet.

## 1. Product

**CivicTrace** — Smart Islamabad Civic Intelligence and Accountability Platform. An individual BS Computer Science semester project.

A web platform that connects citizens, municipal departments, and administrators through intelligent complaint reporting and accountability for Islamabad, Pakistan.

## 2. Problem

Citizens have no single transparent channel to report a civic problem, track what happens to it, and verify whether it was actually fixed. Departments receive issues without clear location, classification, or accountability. There is no shared, verifiable record of a complaint's journey from submission to resolution.

## 3. Users

| User | Needs |
|---|---|
| **Citizen** | Report a problem with a photo and a real location; know which department owns it; track progress; verify the fix. |
| **Department officer** | See only their department's complaints; review, assign, update status, upload repair evidence. |
| **Administrator** | See everything; manage users and departments; monitor performance and city-wide patterns. |

## 4. Goals

1. A citizen can report a problem in under 2 minutes.
2. Every complaint is classified and routed to the right department.
3. Every complaint has a visible, complete history.
4. Resolution is verified by the citizen, not just claimed by a department.
5. All statistics shown come from real records — demo data is clearly labelled.

## 5. Core features (planned)

### Citizen
- Register and log in.
- Report a complaint: photo, category, description, location picked on a real Islamabad map.
- AI-assisted classification: the photo is analysed and a department is suggested.
- Track my complaints: status timeline, department comments, resolution photos.
- Verify or reopen a resolved complaint.
- Notifications on status changes.

### Department
- Department dashboard: new, assigned, in-progress, resolved counts.
- Review complaints, accept or reject with a reason.
- Assign complaints to officers.
- Update status and add comments.
- Upload repair / resolution photos (before-and-after evidence).

### Admin
- Manage users, officers, and departments.
- Monitor all complaints and assignments.
- Analytics: complaints by category, department, sector; average resolution time; verification rate.
- Geographic view: clusters and heatmaps of issues across Islamabad.

## 6. Complaint lifecycle (proposed)

```
Submitted → AI Analysed → Reviewed → Assigned → In Progress → Resolved → Verified
```

Extra states: Rejected, Reopened, Duplicate, Under Review. Every state change is recorded in the complaint's history with who did it and when.

## 7. AI features (planned)

- **Road damage detection** (RDD2022): potholes, longitudinal / transverse / alligator cracks. Returns categories, confidence, and bounding boxes where supported.
- **Garbage and litter detection** (TACO): bottles, bags, wrappers, cans, paper, cardboard.
- Both models must be genuinely trained and evaluated on local Islamabad photos. No accuracy is claimed before that work happens.
- Future candidates: duplicate detection, text classification, summarisation, severity estimation, priority recommendation, before-and-after comparison, hotspot analysis.

## 8. Map (planned)

Real Islamabad geography via OpenStreetMap / MapLibre / Leaflet, with PostGIS in the database. Interactive markers, clustering, filters by category / department / status, heatmaps, sector statistics. The number of sectors in the first release is not decided.

## 9. Non-goals (this project will NOT)

- Claim any government partnership, endorsement, or integration.
- Present simulated complaints as genuine government records.
- Present AI predictions as guaranteed conclusions.
- Replace real departments — this is a student demonstration platform.

## 10. Success criteria (semester demonstration)

- A full journey works end-to-end: citizen reports → AI classifies → department acts → citizen verifies.
- The map shows real Islamabad geography with real complaint markers.
- The AI models are trained and their local evaluation results are shown honestly.
- Every number on every dashboard can be traced to a database record (or is labelled demo data).
