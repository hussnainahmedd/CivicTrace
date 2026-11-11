# CivicTrace — Security

> Status: Draft — planning phase. These are the rules the implementation must follow. Nothing is implemented yet.

## 1. Authentication

- Passwords are hashed (bcrypt or stronger) — never stored in plain text.
- Login returns a short-lived access token; refresh tokens are stored securely and can be revoked.
- Sessions expire; logging out on one device must not silently keep another session alive.
- Failed login attempts are rate-limited.

## 2. Authorisation (roles)

| Role | Can see | Cannot |
|---|---|---|
| Citizen | Own complaints and public issue information | Other citizens' personal details, department internals |
| Department officer | Their department's complaints and assigned work | Other departments' queues, admin settings |
| Admin | Everything | Nothing is hidden, but admin actions are logged |

- Every endpoint checks the caller's role (guards) before doing anything.
- A citizen asking for another citizen's complaint by ID must get a 404, not the data.
- Officers can only change complaints assigned to their department.

## 3. Input validation

- Every request is validated before it reaches a module (pipes / DTOs): required fields, lengths, allowed values, valid IDs.
- File uploads: images only, size limit, type checked by content (not just file name).
- No raw user input reaches the database — parameterised queries / ORM only.

## 4. Data protection

- Personal data (name, phone, email, exact home location) is shown only to people who need it.
- Exact complaint locations on public pages are approximate — never a citizen's home address.
- No secrets in code or in git: API keys and passwords live in environment variables only.
- Demo / seed data must be clearly marked and must never contain real people's data.

## 5. Complaint integrity

- Complaint history is append-only: status changes are recorded, never overwritten or deleted.
- Resolution photos are required before a complaint can be marked Resolved.
- A citizen can reopen a complaint they believe is not fixed; reopening is recorded too.
- AI predictions are stored as predictions with confidence — never as facts.

## 6. Audit logging

- Admin actions (user changes, department changes, role changes) are logged with who, what, and when.
- Login and logout events are logged without storing passwords or tokens.

## 7. Reporting a security issue

Security issues in this student project should be reported to the project owner directly. Do not open a public issue with exploit details.
