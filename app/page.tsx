import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Check,
  Ear,
  HeartHandshake,
  Languages,
  PhoneCall,
  Pill,
  ShieldCheck,
} from "lucide-react";
import { VoicePanel } from "@/components/voice-panel";

const LANG_LINES = [
  { lang: "Malayalam", line: "ഇന്ന് മരുന്ന് കഴിച്ചോ?" },
  { lang: "Hindi", line: "क्या आपने आज दवा ली?" },
  { lang: "Tamil", line: "இன்று மருந்து சாப்பிட்டீர்களா?" },
  { lang: "Bengali", line: "আজ ওষুধ খেয়েছেন?" },
];

const STEPS = [
  {
    n: "01",
    title: "The assistant calls",
    body: "At the time the family chose, SehatSaathi rings the patient's ordinary phone. No app, no smartphone, no reading.",
  },
  {
    n: "02",
    title: "The patient just talks",
    body: "It asks about medicine, sleep and pain in their own language, and listens to the whole answer instead of waiting for a keypress.",
  },
  {
    n: "03",
    title: "Someone is told",
    body: "A missed dose or a worrying answer becomes a calm, ranked alert for the health worker — with the exact words the patient used.",
  },
];

const CAPABILITIES = [
  { icon: Pill, title: "Medicine reminders", body: "Only for schedules a clinician has verified. Nothing is invented." },
  { icon: Ear, title: "Listens properly", body: "Speech, not keypads, so people with poor eyesight are not left out." },
  { icon: BellRing, title: "Calm escalation", body: "Amber for soon, red for now. Never a wall of flashing badges." },
  { icon: Languages, title: "Their language", body: "Malayalam, Hindi, Tamil and more, chosen per patient." },
];

function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-[12px] p-1">
      <span className="grid size-9 place-items-center rounded-[10px] bg-forest text-white">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 9v6M8 6.5v11M12 4v16M16 7v10M20 10v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-[0.9375rem] font-semibold tracking-tight text-ink">SehatSaathi</span>
    </Link>
  );
}

function CallCard() {
  return (
    <div className="card relative w-full max-w-[400px] overflow-hidden p-5 shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full bg-mint text-sm font-semibold text-forest">RK</span>
          <div className="leading-tight">
            <p className="text-sm font-medium text-ink">Ramesh Kumar, 72</p>
            <p className="text-xs text-muted">Vengola · Malayalam</p>
          </div>
        </div>
        <span className="chip chip-stable">
          <span className="size-1.5 rounded-full bg-emerald" aria-hidden />
          Check-in
        </span>
      </div>

      <div className="mt-4 space-y-2.5 text-[0.8125rem] leading-relaxed">
        <p className="rounded-[12px] rounded-tl-[4px] bg-bg px-3.5 py-2.5 text-ink">
          Good morning Ramesh ji. Did you take your diabetes tablet after breakfast?
        </p>
        <p className="ml-auto max-w-[88%] rounded-[12px] rounded-tr-[4px] bg-forest px-3.5 py-2.5 text-white">
          I took the morning one. I forgot the night one yesterday.
        </p>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-amber-line bg-amber-soft px-3.5 py-3">
        <BellRing size={15} className="mt-0.5 shrink-0 text-amber" aria-hidden />
        <p className="text-xs leading-relaxed text-amber">
          <span className="font-semibold">Sent to Meera, health worker:</span> evening Metformin possibly missed.
        </p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Wordmark />
          <nav aria-label="Landing" className="flex items-center gap-1 text-sm sm:gap-2">
            <a href="#how" className="hidden rounded-[10px] px-3 py-2 text-muted hover:text-ink sm:inline-block">
              How it works
            </a>
            <a href="#try" className="hidden rounded-[10px] px-3 py-2 text-muted hover:text-ink sm:inline-block">
              Try the voice
            </a>
            <Link href="/login" className="hidden rounded-[10px] px-3 py-2 text-muted hover:text-ink sm:inline-block">
              Sign in
            </Link>
            <Link href="/dashboard" className="btn btn-primary h-10 min-h-10 px-4 text-sm">
              Open dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(60%_60%_at_70%_20%,rgba(35,121,91,0.12),transparent_70%)]"
            aria-hidden
          />
          <div className="relative mx-auto grid max-w-[1180px] items-center gap-12 px-4 pb-20 pt-12 sm:px-6 md:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-10 lg:px-8 lg:pb-28">
            <div className="animate-rise">
              <p className="eyebrow">For families and community health workers</p>
              <h1 className="display mt-4 text-[clamp(2.75rem,7.5vw,5.25rem)] text-ink">
                Healthcare that speaks <em className="text-emerald">your language.</em>
              </h1>
              <p className="prose-lead mt-6">
                SehatSaathi phones elderly patients every day, asks how they are in Malayalam, Hindi or Tamil,
                and listens. When something is wrong, the one person who can help hears about it first.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#try" className="btn btn-primary h-12 px-6">
                  <PhoneCall size={17} aria-hidden />
                  Try the voice assistant
                </a>
                <a href="#how" className="btn btn-ghost h-12 px-6">
                  See how it works
                  <ArrowRight size={16} aria-hidden />
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                {["Works on any phone", "No app for patients", "Clinician-approved medicine only"].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check size={15} className="text-emerald" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative flex justify-center lg:justify-end">
              <div className="absolute -right-24 -top-16 hidden size-[420px] rounded-full border border-mint-deep/70 lg:block" aria-hidden />
              <div className="absolute -right-6 top-10 hidden size-[300px] rounded-full border border-mint-deep/60 lg:block" aria-hidden />
              <CallCard />
            </div>
          </div>
        </section>

        {/* Languages band */}
        <section aria-label="Languages" className="border-y border-border bg-surface">
          <div className="mx-auto grid max-w-[1180px] gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {LANG_LINES.map((item) => (
              <div key={item.lang} className="bg-surface px-6 py-7">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-faint">{item.lang}</p>
                <p className="mt-2 text-xl leading-snug text-ink">{item.line}</p>
              </div>
            ))}
          </div>
          <p className="mx-auto max-w-[1180px] px-6 pb-6 pt-3 text-xs text-muted lg:px-8">
            “Did you take your medicine today?” — the first question of every morning check-in.
          </p>
        </section>

        {/* Problem: editorial split */}
        <section className="mx-auto grid max-w-[1180px] gap-10 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:px-8">
          <div>
            <p className="eyebrow">Why voice</p>
            <h2 className="display mt-3 text-[clamp(2.25rem,5vw,3.5rem)] text-ink">
              The people who most need reminders are the ones apps leave out.
            </h2>
          </div>
          <div className="space-y-5 text-[1.0625rem] leading-relaxed text-muted lg:pt-10">
            <p>
              An 80-year-old in a village may have a basic phone, poor eyesight and no English. A pill box app is
              no help. A text message in the wrong script is no help.
            </p>
            <p>
              A voice she recognises, asking in her own language, is. And the daughter in Bengaluru or the health
              worker covering forty homes gets the one line that matters — not forty calls of their own to make.
            </p>
          </div>
        </section>

        {/* How it works: numbered steps on forest */}
        <section id="how" className="scroll-mt-20 bg-forest text-white">
          <div className="mx-auto max-w-[1180px] px-4 py-20 sm:px-6 md:py-24 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint-deep">How it works</p>
            <h2 className="display mt-3 max-w-2xl text-[clamp(2.25rem,5vw,3.5rem)]">Three steps, every morning.</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((step) => (
                <li key={step.n} className="border-t border-white/20 pt-5">
                  <p className="tnum display text-4xl text-mint-deep">{step.n}</p>
                  <h3 className="mt-3 text-lg font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-mint">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Try it */}
        <section id="try" className="scroll-mt-20 mx-auto max-w-[1180px] px-4 py-20 sm:px-6 md:py-28 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <p className="eyebrow">Try the voice</p>
              <h2 className="display mt-3 text-[clamp(2.25rem,5vw,3.5rem)] text-ink">
                Ask it what a health worker would.
              </h2>
              <p className="prose-lead mt-5">
                This is the same assistant caregivers use in the dashboard. Once you sign in it answers from
                your own patient records, not a script. Tap the circle and speak, or type.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-muted">
                <li className="flex gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-emerald" aria-hidden />
                  Real speech recognition in Chrome and Edge; a typed fallback everywhere else — sign in first
                </li>
                <li className="flex gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-emerald" aria-hidden />
                  Patients are fictional sample records, clearly marked as demo data
                </li>
              </ul>
            </div>
            <div className="card p-5 sm:p-8">
              <VoicePanel variant="hero" />
            </div>
          </div>
        </section>

        {/* Capabilities grid */}
        <section className="border-t border-border bg-surface">
          <div className="mx-auto max-w-[1180px] px-4 py-20 sm:px-6 md:py-24 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div>
                <p className="eyebrow">What it does</p>
                <h2 className="display mt-3 text-[clamp(2rem,4.5vw,3rem)] text-ink">
                  Small, careful, and honest about its limits.
                </h2>
              </div>
              <div className="grid gap-px overflow-hidden rounded-[16px] border border-border bg-border sm:grid-cols-2">
                {CAPABILITIES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="bg-surface p-6">
                      <Icon size={20} strokeWidth={1.7} className="text-emerald" aria-hidden />
                      <h3 className="mt-4 text-[0.9375rem] font-semibold tracking-tight text-ink">{item.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.body}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Quote */}
        <section className="mx-auto max-w-[1180px] px-4 py-20 sm:px-6 md:py-28 lg:px-8">
          <figure className="mx-auto max-w-3xl text-center">
            <HeartHandshake size={28} strokeWidth={1.5} className="mx-auto text-emerald" aria-hidden />
            <blockquote className="display mt-6 text-[clamp(1.75rem,4vw,2.75rem)] text-ink">
              “I used to make thirty calls before lunch. Now I make the four that matter.”
            </blockquote>
            <figcaption className="mt-5 text-sm text-muted">
              The goal we design for, in the words of a community health worker we interviewed
            </figcaption>
          </figure>
        </section>

        {/* Safety + CTA */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[1180px] gap-8 rounded-[20px] bg-forest-deep px-6 py-12 text-white sm:px-10 md:grid-cols-[minmax(0,1.2fr)_auto] md:items-end md:py-14">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-mint-deep">
                <ShieldCheck size={14} aria-hidden />
                Built with care rules
              </p>
              <h2 className="display mt-3 text-[clamp(2rem,4.5vw,3rem)]">
                It never decides treatment. It makes sure someone who can, knows.
              </h2>
              <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-mint">
                Medicine schedules come only from a clinician. Calls that did not connect are shown as not
                connected. Every alert carries the patient&apos;s own words.
              </p>
            </div>
            <a href="#try" className="btn h-12 bg-white px-6 text-forest hover:bg-mint">
              Try the voice assistant
              <ArrowRight size={16} aria-hidden />
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <Wordmark />
          <p className="text-xs">
            Hackathon prototype · demo data only · not a medical device
          </p>
        </div>
      </footer>
    </div>
  );
}
