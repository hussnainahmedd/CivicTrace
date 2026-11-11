# CivicTrace — Data Model (Planned)

> Status: Draft — planning phase. No database exists yet. Field lists are planned and will be finalised when the database is created.

## Entities

### User
- id, name, email (unique), passwordHash, phone (optional)
- role: `citizen` | `officer` | `department_admin` | `admin`
- departmentId (for officers / department admins, null for citizens)
- createdAt, updatedAt

### Department
- id, name, slug (unique), description
- categories it handles (e.g. Roads & Infrastructure → potholes, cracks)
- contactEmail (optional), isActive
- createdAt, updatedAt

### Complaint
- id, title, description, category
- status: `submitted` | `ai_analysed` | `reviewed` | `assigned` | `in_progress` | `resolved` | `verified` | `rejected` | `reopened` | `duplicate` | `under_review`
- latitude, longitude (PostGIS point), sector (optional), addressText (optional)
- reporterId → User, departmentId → Department, assignedOfficerId → User (nullable)
- priority: `low` | `medium` | `high` | `urgent` (set by department, not by the citizen)
- isDemoData (boolean — true for clearly labelled demonstration records)
- createdAt, updatedAt, resolvedAt (nullable), verifiedAt (nullable)

### ComplaintPhoto
- id, complaintId → Complaint
- url, kind: `report` | `evidence` (before / after)
- uploadedById → User, createdAt

### ComplaintHistory (append-only)
- id, complaintId → Complaint
- fromStatus, toStatus, changedById → User, comment (optional)
- createdAt — history rows are never edited or deleted

### AIAnalysis
- id, complaintId → Complaint, photoId → ComplaintPhoto
- model: `road-damage` | `litter`
- predictions: list of { label, confidence, boundingBox? }
- suggestedDepartmentId → Department (nullable)
- createdAt — stored as a prediction, never as a fact

### Assignment
- id, complaintId → Complaint, officerId → User, assignedById → User
- note (optional), createdAt, completedAt (nullable)

### Notification
- id, userId → User, complaintId → Complaint (nullable)
- type: `status_change` | `assigned` | `verified` | `reopened`
- message, isRead, createdAt

### Sector
- id, name (e.g. "F-7"), boundary (PostGIS polygon), createdAt

## Relations (summary)

- One **User** reports many **Complaints**; one **Complaint** belongs to one **User**.
- One **Department** receives many **Complaints**; one **Complaint** belongs to one **Department**.
- One **Complaint** has many **Photos**, many **History** rows, one **AIAnalysis** (per photo analysed), and many **Assignments** over time.
- One **Officer** (User) can hold many **Assignments**.

## Rules

- Deleting a user never deletes their complaints — records are kept, the user is anonymised instead.
- Demo data (`isDemoData = true`) is always labelled in the interface and excluded from any "real" statistics.
- Locations on public pages are approximate; exact coordinates are visible only to the assigned department and admins.
