# SehatSaathi — build plan

## Goal and users

SehatSaathi is a voice-first care companion for families and community caregivers in India: a
phone-driven assistant that checks on elderly patients in their own language, records what they
said, and puts anything worrying in front of one human caregiver.

Users: Meera Nair, a community health worker in Kerala who manages 20–40 patients from a phone or a
shared clinic laptop. Her job, in order: know who needs her today, understand why, and act.

"Working" means: the landing page explains the product in one screen; the dashboard shows real
counts, a real attention list and real call activity from Postgres; Meera can add a patient and see
them again after a reload; and the microphone either really listens or says plainly that the browser
cannot, instead of pretending.

## Design brief

- **Who:** a 34-year-old health worker on a Redmi phone in a clinic corridor, and the anxious
  daughter at home; both need calm, not dashboards of charts.
- **Job per screen:** landing → believe voice is the product; dashboard → decide what to do next in
  under a minute; patients → find or add one person; voice → capture intent without typing.
- **Mood:** calm, trustworthy, quietly premium.
- **Direction:** clinical editorial — warm off-white paper, forest-green ink, one large circular audio
  form as the only ornament, Instrument Serif display against Inter UI type, tabular numerals in
  every table.
- **Memorable thing:** the breathing voice ring that turns into a live waveform when you speak, in
  the hero and in the app.

Tokens (one file, `app/globals.css`): `--bg #F7F9F7`, `--surface #FFFFFF`, `--ink #18251F`,
`--muted #78847D`, `--border #E6ECE7`, `--forest #174C3B`, `--emerald #23795B`, `--mint #E7F3EC`,
`--amber #D9A441`, `--critical #D9534F`; radii 12/16; shadows sm/md; 4px spacing scale; type scale
13/14/16/18/24/32/48/72 via clamp.

## Scope

**In this run (Phase 1):** landing page; app shell with sidebar, header, working voice command
engine; dashboard with three summary cards, attention table and recent voice activity, all read from
Postgres through the API; patients list with search, add-patient dialog and a real POST; patient
profile page with the three tabs reading seeded medication and call history.

**Later:** medication scheduling writes, call dispatch through a telephony provider (Twilio/Exotel),
alert acknowledge/resolve workflow, settings, authentication with caregiver accounts, Hindi/Malayalam
UI strings, Whisper/Bhashini ASR behind `/api/voice/transcribe`.

## Architecture

- **Next.js 16 App Router** (React 19, TypeScript) — server components read Postgres directly;
  mutations and the voice engine go through route handlers so the browser never sees SQL.
- **Tailwind v4** with tokens declared once in `@theme`, plus a few component classes. No shadcn/ui
  install: the handful of primitives (dialog, tabs, table, toast) are hand-built against the same
  tokens to avoid shipping a component library the brief does not need.
- **Postgres 18** on this machine, database `sehatsaathi`, accessed with `pg` (pooled, parameterised
  queries only). Schema in `db/schema.sql`, applied idempotently by `npm run db:setup`; fictional
  seed data in `db/seed.sql` and `npm run db:seed`. No ORM: five tables, plain SQL is auditable.
- **Fonts** self-hosted from npm (`@fontsource/inter`, `@fontsource/instrument-serif`) so the build
  needs no Google Fonts fetch.
- **Voice:** `lib/command-engine.ts` (pure, unit-testable) parses intents; the browser uses
  `SpeechRecognition`/`webkitSpeechRecognition` when present, otherwise the UI says "demo mode" and
  keeps the typed command bar. `/api/voice/command` answers with real data ("how many calls were
  completed today"). No microphone input is ever simulated.
- **Data model:** `patients`, `caregivers`, `medications`, `calls`, `alerts`. Every medication row
  carries `prescribed_by` and `verified`; nothing in the app can create a schedule without both.
- **Auth:** none yet — single demo caregiver (`DEMO_CAREGIVER_ID`); stated in the UI footer as demo
  mode. Phase 4 adds real accounts.
- **Secret-dependent:** `DATABASE_URL` (a local Postgres connection string is the documented default in
  `lib/db.ts`; deployment sets the real URL). Twilio/Bhashini keys arrive in Phase 2 via Vault.

## Risks and assumptions

- No telephony or ASR provider is configured, so no real outbound call is placed and the call list is
  seed data. The UI labels this "Demo data" and never claims a call succeeded.
- Browser speech recognition only works in Chromium-family browsers over localhost/https; Safari and
  Firefox fall back to typing. Stated inline, not hidden.
- Postgres runs on this machine; a deployed instance needs `DATABASE_URL` pointed at a hosted database.

## Phase 1: Landing, dashboard and patient intake on a real database

Goal: every number on screen comes from Postgres, and a patient added in the UI survives a reload.

- [x] Schema + seed applied to local Postgres; `npm run db:setup && npm run db:seed` is idempotent
- [x] Landing page at `/` with the voice ring, problem, how-it-works, capabilities, caregiver and CTA
- [x] App shell: sidebar, header with search + mic + Add patient, responsive drawer under 900px
- [x] Dashboard at `/dashboard`: three cards, attention table, recent voice activity — all from SQL
- [x] Patients at `/patients`: search, table, Add patient dialog POSTing to `/api/patients`
- [x] Patient profile at `/patients/[id]` with Overview / Medication / Voice history tabs
- [x] Voice command engine + header mic (real SpeechRecognition, honest demo fallback)
- [x] `npm run build` clean; API round-trip; browser check at 390 and 768 px

Acceptance: open `/dashboard`, add a patient from `/patients`, reload — the patient is in the table
and Total Patients has gone up by one.

## Phase 2: Medication and calls

Goal: a caregiver can read a clinician-approved schedule and see a full call timeline.

- [x] Medication page with morning/afternoon/evening timeline and verification badges
- [x] Call timeline with scheduled/completed/unanswered/failed, detail panel and transcript view
- [x] Test-call button that refuses honestly until a telephony provider key is configured

Acceptance: `/calls` shows every call with outcome and transcript; no call can be marked completed by
the client.

## Phase 3: Alerts workflow

Goal: nothing urgent is missed.

- [x] Alerts page with priority, assignee, acknowledge and resolve (real PATCH + audit timestamp)
- [ ] Dashboard "Needs attention" derived from unresolved alerts, not a separate list — the card and
      table still derive from patient status (`getDashboardSummary`); the alerts page carries the
      alert-level view
- [x] Inline optimistic update with rollback on failure (banner, not a toast)
- [x] Settings page: caregiver profile, assistant language / read-aloud, connection status

Acceptance: resolving an alert removes it from the attention table after reload.

## Phase 4: Accounts, languages and real telephony

Goal: make it deployable for a real clinic.

- [ ] Caregiver auth (Clerk or Supabase Auth) replacing the demo caregiver
- [ ] Hindi and Malayalam UI strings for the caregiver-facing screens
- [ ] Twilio/Exotel outbound calls behind a server action, transcript written back to `calls`
- [ ] Deploy with hosted Postgres; Vault-managed secrets
