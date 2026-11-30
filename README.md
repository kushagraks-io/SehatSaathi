# SehatSaathi

**Healthcare that speaks your language.** A voice-first home-care companion for community health workers in India — built for the Scaler × Wispr Flow *India Runs on Voice* hackathon.

SehatSaathi checks in on elderly and chronically ill patients by phone each day, in the language they actually speak, and turns what they say into a short, calm list of who needs a person today. The caregiver asks questions out loud — "How many calls today?", "Find Ramesh Kumar", "Show unresolved reminders" — and the assistant answers from the patient record and moves to the right screen.

Nothing here decides treatment. The assistant records what a patient says, and every medication reminder comes from a schedule a clinician has approved.

## What it does

- **Voice assistant** — the centre of the product: an animated listening ring, microphone capture in the browser, transcription by the Wispr Flow API, stop/cancel, spoken replies, and typed input when a microphone is unavailable.
- **Overview** — how many patients you look after, calls completed today, and who needs attention, ranked by urgency.
- **Patients** — searchable list, add a patient, and a profile with Overview, Medication and Voice history tabs.
- **Medication schedule** — every dose is marked *Clinician confirmed* or *Awaiting clinician*; the assistant can never create or change one.
- **Voice calls** — the call log with a transcript panel for each check-in.
- **Alerts** — calm amber and red cards, no flashing; acknowledge or resolve each one.
- **Settings** — assistant behaviour such as reading replies aloud, saved on the device.

## Stack

Next.js 16 (App Router, server components, route handlers) · TypeScript · Tailwind CSS v4 · Lucide icons · PostgreSQL via `pg`.

## Running it

The fastest path is Docker: it starts the app and its own Postgres, creates the tables and loads the demo data.
No `.env` file and no API keys are needed — anything that needs a key says *Key not set* and the typed command bar
keeps working.

```bash
docker compose up        # http://localhost:3000
```

That one command is the whole setup: it builds the app, starts Postgres, applies `db/schema.sql`, loads the
seeded demo data and serves the app on port 3000. Sign in as **Meera Nair** or **Arjun Pillai** (no password)
to open the dashboard, or stay on the landing page to read what the product does.

`docker compose down` stops it; `docker compose down -v` also drops the demo database. To turn voice input on,
copy `.env.example` to `.env` and set `WISPR_FLOW_API_KEY`, then `docker compose up` again.

### Signing in

The dashboard pages sit behind `/login`, where you pick one of the two seeded caregivers (Meera Nair, Arjun
Pillai). There is no password and no account creation: the choice sets an `httpOnly` cookie holding that
caregiver's id, and every page and API then reads only that caregiver's patients, calls, medication and
alerts — Meera has five patients, Arjun three. New patients are recorded against the signed-in caregiver.
It is a demo sign-in, not authentication — anyone can forge the cookie, so do not use it with real records.

### Without Docker

You need a Postgres database, Node 20 or later, and a `.env.local` with a connection string.

```bash
npm install

# create the tables and load the eight fictional patients
DATABASE_URL=postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi npm run db:setup
DATABASE_URL=postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi npm run db:seed

npm run dev        # http://localhost:3000
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes in deployment | Postgres connection string. Defaults to `postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi` |
| `WISPR_FLOW_API_KEY` | for voice input | Wispr Flow API key, used server-side only. Without it the assistant shows *Key not set* and typed commands keep working |

`.env.example` lists every variable with a placeholder value. None of them is required to start the app.

Wispr Flow's Voice Interface API is invite-only: create a key at
[platform.wisprflow.ai](https://platform.wisprflow.ai) once your organisation is approved (ask
enterprise@wisprflow.ai), then put it in `.env.local` as `WISPR_FLOW_API_KEY`. The key never reaches
the browser — see [How the voice part works](#how-the-voice-part-works).

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:setup` | Apply `db/schema.sql` |
| `npm run db:seed` | Load `db/seed.sql` |

`db/schema.sql` creates five tables — `caregivers`, `patients`, `medications`, `calls`, `alerts`.

## How the voice part works

Speech is captured with `MediaRecorder` (`lib/audio.ts`), which stops on a pause of about 1.6 seconds,
on a tap, or after 45 seconds. The recording is decoded and re-encoded as 16 kHz mono PCM16 WAV — the
only format Flow accepts — and posted to `POST /api/voice/transcribe`.

That route handler adds the patient names as Flow's `dictionary_context` (so names like *Ramesh
Kumar* are spelled right), calls `POST https://platform-api.wisprflow.ai/api/v1/dash/api` with
`WISPR_FLOW_API_KEY`, and returns `{ transcript }`. The key stays on the server; the audio is not
stored. Flow also removes filler words and applies its own auto-edits to what it heard.

The transcript then goes to `POST /api/voice/command`, where `lib/command-engine.ts` matches it into
intents: attention list, calls today, patient count, find a patient, add a patient, or navigate. The
answer is spoken back with the device's `speechSynthesis` voice. With no key, or in a browser that
cannot record, the ring says so plainly and the typed command bar does the same work.

## Demo, not a medical device

Calls, transcripts and patients are seed data and the app says so in a demo-workspace banner — no real dialling or SMS happens. The sign-in page picks a caregiver without a password, so treat every account as the same public demo workspace.

## Deploying

Any Node host with a Postgres database works. On Netlify, Next.js needs no extra configuration; set `DATABASE_URL` to a hosted Postgres (Neon, Supabase, RDS), set `WISPR_FLOW_API_KEY` for voice input, and load the two SQL files before the first request.
