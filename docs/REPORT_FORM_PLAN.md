# CivicTrace — File a Complaint Form Plan (ready to build on his word)

> Status: PLAN ONLY — prepared 2026-11-14 morning. No code written, nothing
> pushed, no database change made. The build starts only on Hussnain's go-ahead,
> one page at a time, same as login, landing v3 and the citizen dashboard.
>
> **Decisions LOCKED 2026-11-16** (owner: "go with recommended") — §7 resolved:
> (1) photo storage = Supabase Storage bucket `complaint-photos`, created by
> him in his dashboard; (2) AI suggestion card = Phase B, after the deployed
> `/api` 500 is fixed; (3) category→department map confirmed as in §4
> (litter + waste_management → Waste Management; `other` → Roads &
> Infrastructure fallback, department editable); (4) after submit, land on
> the new complaint's tracking detail page. Build awaits his go.
>
> **BUILT 2026-11-16** on the owner's go — the form, the pin picker and the
> tracking page (`/complaints/:id`) shipped in one commit with the README
> updated. Photo storage is migration 003
> (`supabase/migrations/20261116_003_complaint_photos_storage.sql`), which
> the owner runs in the SQL Editor; the AI card remains Phase B.
>
> Where it lives: it replaces the honest placeholder in
> `frontend/src/pages/citizen/ReportPage.tsx` at route `/report`.
> That file already auth-gates (redirects to `/login` when signed out) and
> names the three steps the form must deliver: pin it, AI reads it, it goes
> public. The dashboard's report buttons already land here.

## 1. What the page is (locked design map)

- **Pattern:** a single focused form, max-w-2xl, same identity as the
  dashboard and landing v3: warm off-white paper `#f6f8f6`, deep navy ink
  `#172b3a`, teal primary `#087e78`, Inter, thin borders, small-caps
  eyebrows, restrained shadows. No card-grid sprawl.
- **PRD goal:** a citizen reports a problem in under 2 minutes
  (`docs/PRD.md` § "Report a complaint: photo, category, description,
  location picked on a real Islamabad map").
- **Motion:** Framer Motion spring entrance like the login rebuild and the
  dashboard, `prefers-reduced-motion` respected. Motion is the verdict, not
  the feature list — same standard as landing v3.
- **Mobile-first:** the photo step must work from a phone camera; the map
  pin must be tappable, not desktop-only.

## 2. Sections, in build order

1. **Photo first** — upload / take a photo. One photo in v1 (the table
   holds a single `photo_url`; see §5 for the storage decision). Show a
   real preview, allow retake/remove. No photo = the form still submits —
   a citizen without a camera is not blocked — but the UI nudges toward
   adding one, since the photo is what the AI card reads.
2. **What + where (map pin)** — title (4–120 chars) + description
   (≤2000 chars), then a real MapLibre Islamabad map to drop the pin.
   Same component family as the login MiniMapCard and the landing hero
   map, sized `h-full w-full` (the 2026-11-12 zero-height lesson — never
   `absolute inset-0` on a MapLibre container). Geolocation: fly to the
   visitor's own location with a pulsing "You are here" dot when allowed,
   Islamabad fallback otherwise — exactly as landing v3 / login already do.
   `area_label` (e.g. sector) is a free-text field pre-filled from the pin
   when a reverse-geocode label is available, editable by the citizen.
3. **Category + department** — category select (the 12 values in migration
   002), department auto-filled from the category→department map (§4) and
   shown, not hidden: the citizen sees who owns it before submitting.
   Citizen picks the category; the department follows from it.
4. **AI analysis card (Phase B — see §6)** — the trained models suggest a
   category and department from the photo, with confidence, framed as
   "the AI suggests, you decide". The citizen accepts or overrides; the
   suggestion is stored as a suggestion, never as a fact.
5. **Review + submit** — one summary screen (photo thumb, title, category,
   department, pin), Submit writes one row to `public.complaints` with
   status `submitted`, then routes to the dashboard / tracking detail.
   Success and failure states are honest: a failed insert shows the real
   error, never a fake success.

## 3. Validation (course concepts, per his standing rule)

- Client mirrors the database checks exactly, so a submit that passes the
  form cannot fail the table: title 4–120 chars, description ≤2000 chars,
  category and department inside their migration-002 enums.
- Real-time validation with regex (the Full Stack outline concept used on
  login/landing): title/description length + character feedback as he
  types, pin-required check before submit ("drop a pin so the department
  can find it"), photo optional.
- Submit button stays disabled until title + category + pin are valid;
  the reason is shown inline, not as a mystery.

## 4. Category → department map (derived from migration 002 enums)

| Category | Department |
|---|---|
| road_damage | Roads & Infrastructure |
| streetlight | Electrical & Streetlight |
| litter, waste_management | Waste Management |
| water_supply | Water Supply |
| drainage_sewerage | Drainage & Sewerage |
| parks_environment | Parks & Environment |
| traffic_safety | Traffic & Road Safety |
| building_property | Building & Public Property |
| sanitation | Sanitation & Public Facilities |
| telecom_infrastructure | Telecommunications & Public Infrastructure |
| other | Roads & Infrastructure (fallback — citizen can change it) |

Note the judgement call: `litter` and `waste_management` both map to Waste
Management, and `other` has no natural owner, so it defaults to Roads &
Infrastructure with the department field left editable. He confirms or
corrects this map at build time — the 10 departments are proposed, not
official government names.

## 5. What the database already covers — and the one gap

- **Covered, no new migration for v1:** migration 002
  (`supabase/migrations/20261113_002_complaints.sql`) is APPLIED — he ran
  it 2026-11-13 before the dashboard push, and anon access is verified
  denied. The `complaints` table + lifecycle enum + RLS (citizens insert
  only their own rows, `user_id = auth.uid()`) is exactly what the submit
  needs. No migration 003 for the v1 form.
- **Gap — photo storage (decision for him, §7):** the table holds
  `photo_url text` but no Storage bucket exists yet. Options: (a) he
  creates a Supabase Storage bucket `complaint-photos` in his dashboard
  (his config alone, per standing rule) with an authenticated-only policy
  matching the table RLS, and the form uploads there; (b) v1 ships
  text + map only and photo lands in v1.1. Recommendation: (a) — the PRD
  makes the photo core to the flow, and the bucket is a 5-minute dashboard
  click, not a code change.
- **Not needed in v1:** `complaint_history` and `ai_analysis` tables do
  not exist yet (DATA_MODEL plans them). The v1 submit only writes a
  `submitted` row; history + AI storage become migration 003 when the
  tracking detail page / AI card lands. Do not invent them now.

## 6. AI card — honest sequencing (Phase B, not faked into v1)

- The models are real and in the repo: road damage YOLO11n mAP50 0.4599,
  litter YOLO11n mAP50 0.5234 (`ai/models/road-damage/`,
  `ai/models/litter/`), each ~6 MB. Scores are on international datasets
  (RDD2022 / TACO), not Islamabad photos — never presented as local
  accuracy. Litter covers only 6 classes (Bottle, Can, Paper, Plastic
  bag - wrapper, Cup, Carton).
- **Blocker, stated plainly:** the deployed `/api` backend returns 500
  FUNCTION_INVOCATION_FAILED even with env vars set — it needs his Vercel
  runtime log and does NOT block login. Until `/api` is healthy there is
  no live inference path, so the AI card cannot run in v1.
- **Sequencing:** v1 = form + pin + submit (no AI call, no fake
  suggestion). Phase B, once `/api` is healthy = photo → model →
  suggested category + department + confidence, citizen accepts or
  overrides, suggestion stored as a suggestion. If he prefers, the card
  can run client-side later — that is a separate decision, not assumed
  here.

## 7. Decisions for him (at build time, not now)

1. **Photo storage:** (a) Supabase Storage bucket `complaint-photos`
   (his dashboard click) or (b) v1 without photo upload. Recommendation:
   (a).
2. **AI card in v1 or Phase B:** recommendation Phase B (v1 ships the
   working form; the card waits on the `/api` 500 fix). If he wants the
   card in v1, the `/api` fix comes first.
3. **Category→department map (§4):** confirm, especially the `other`
   fallback and the litter/waste_management share.
4. **After submit:** land on the dashboard (My Complaints, new row on
   top) or on the tracking detail for the new complaint. Recommendation:
   tracking detail — the citizen just filed it and wants to see it live.

## 8. Build checklist (when he says go)

- [ ] Replace `ReportPage.tsx` placeholder with the form (§2), keeping
      the auth gate and the 3-step language.
- [ ] Map pin component (MapLibre, `h-full w-full`, geolocation fly-to
      + Islamabad fallback, same as landing/login).
- [ ] Category select + department auto-fill from §4 map.
- [ ] Photo upload (only after decision 1) with preview / retake.
- [ ] Client validation mirroring migration 002 (§3).
- [ ] Submit → `supabase.from('complaints').insert(...)` with
      `user_id` from the session, status `submitted`; success route per
      decision 4; honest error state.
- [ ] AI card — Phase B only, after the `/api` 500 is fixed (§6).
- [ ] README updated with the commit, per his standing rule; production
      build passes; one batched push (Vercel deploy quota).
