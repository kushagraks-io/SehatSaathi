# SehatSaathi

**Healthcare that speaks your language.** A voice-first home-care companion for community health workers in India — built for the Scaler × Wispr Flow *India Runs on Voice* hackathon.

SehatSaathi checks in on elderly and chronically ill patients by phone each day, in the language they actually speak, and turns what they say into a short, calm list of who needs a person today. The caregiver asks questions out loud — "How many calls today?", "Find Ramesh Kumar", "Show unresolved reminders" — and the assistant answers from the patient record and moves to the right screen.

Nothing here decides treatment. The assistant records what a patient says, and every medication reminder comes from a schedule a clinician has approved.

## What it does

- **Voice assistant** — the centre of the product: an animated listening ring with five states, live transcription, stop/repeat/cancel, and typed input when a microphone is unavailable. Browser speech recognition for the demo; the intent engine is modular so Bhashini or Whisper can replace it.
- **Overview** — how many patients you look after, calls completed today, and who needs attention, ranked by urgency.
- **Patients** — searchable list, add a patient, and a profile with Overview, Medication and Voice history tabs.
- **Medication schedule** — every dose is marked *Clinician confirmed* or *Awaiting clinician*; the assistant can never create or change one.
- **Voice calls** — the call log with a transcript panel for each check-in.
- **Alerts** — calm amber and red cards, no flashing; acknowledge or resolve each one.
- **Settings** — assistant behaviour such as reading replies aloud, saved on the device.

## Stack

Next.js 16 (App Router, server components, route handlers) · TypeScript · Tailwind CSS v4 · Lucide icons · PostgreSQL via `pg`.

## Running it locally

You need a Postgres database, Node 20 or later, and a `.env.local` with a connection string.

```bash
npm install

# create the tables and load the eight fictional patients
DATABASE_URL=postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi npm run db:setup
DATABASE_URL=postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi npm run db:seed

npm run dev        # http://localhost:3000
```

`DATABASE_URL` is the only required variable. It defaults to `postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi` when unset.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:setup` | Apply `db/schema.sql` |
| `npm run db:seed` | Load `db/seed.sql` |

`db/schema.sql` creates five tables — `caregivers`, `patients`, `medications`, `calls`, `alerts`.

## How the voice part works

Speech is captured in the browser (`SpeechRecognition`, with a typed fallback), sent to `POST /api/voice/command`, and matched by `lib/command-engine.ts` into intents: attention list, calls today, patient count, find a patient, add a patient, or navigate. The answer is spoken back with `speechSynthesis`. Swap in a hosted ASR and TTS behind that one endpoint to go multilingual in production.

## Demo, not a medical device

Calls, transcripts and patients are seed data and the app says so in a demo-workspace banner — no real dialling or SMS happens. There is no sign-in yet, so anyone with the URL acts as the caregiver.

## Deploying

Any Node host with a Postgres database works. On Netlify, Next.js needs no extra configuration; set `DATABASE_URL` to a hosted Postgres (Neon, Supabase, RDS) and load the two SQL files before the first request.
