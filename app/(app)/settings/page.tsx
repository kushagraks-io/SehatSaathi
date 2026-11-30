import { Database, Languages, Mic, PhoneOff, ShieldCheck, UserRound } from "lucide-react";
import { AssistantSettings } from "@/components/assistant-settings";
import { getCaregiverProfile, getDemoCounts } from "@/lib/queries";
import { requireCaregiver } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const caregiver = await requireCaregiver();
  const [profile, counts] = await Promise.all([
    getCaregiverProfile(caregiver.id),
    getDemoCounts(caregiver.id),
  ]);
  const telephony = Boolean(
    process.env.EXOTEL_API_KEY || process.env.TWILIO_ACCOUNT_SID || process.env.TELEPHONY_API_KEY,
  );
  const speech = Boolean(process.env.WISPR_FLOW_API_KEY);

  return (
    <div className="space-y-5">
      <section>
        <p className="eyebrow">Your workspace</p>
        <h2 className="display mt-1.5 text-[2rem] leading-tight text-ink sm:text-[2.5rem]">Settings</h2>
        <p className="mt-1 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
          Who you are, how the assistant speaks, and what this workspace is actually connected to.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <section className="card p-5">
          <div className="flex items-center gap-2">
            <UserRound size={15} className="text-faint" aria-hidden />
            <h3 className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-faint">Caregiver</h3>
          </div>

          <div className="mt-3 flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-forest text-sm font-semibold text-white">
              {(profile?.name ?? "Caregiver")
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold text-ink">{profile?.name ?? "Not signed in"}</p>
              <p className="text-sm text-muted">{profile?.role ?? "Community health worker"}</p>
              <p className="tnum mt-1 text-xs text-faint">
                {profile?.phone ?? "No phone on record"}
                {profile?.email ? ` · ${profile.email}` : ""}
              </p>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
            <div>
              <dt className="text-xs text-muted">Patients in your care</dt>
              <dd className="tnum mt-0.5 text-lg font-semibold text-ink">{counts.patients}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Unresolved alerts</dt>
              <dd className="tnum mt-0.5 text-lg font-semibold text-ink">{counts.openAlerts}</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-start gap-2.5 border-t border-border pt-4">
            <Languages size={15} className="mt-0.5 shrink-0 text-faint" aria-hidden />
            <p className="text-xs leading-relaxed text-muted">
              <span className="font-medium text-ink">Speaks: </span>
              {(profile?.languages ?? []).join(", ") || "Not recorded"}. Calls use the patient&apos;s own language,
              not yours.
            </p>
          </div>

          <p className="mt-4 rounded-[12px] bg-bg/70 px-3 py-2 text-xs leading-relaxed text-faint">
            Profiles are managed by the clinic. Ask your supervisor to change a name or phone number.
          </p>
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-faint" aria-hidden />
            <h3 className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-faint">
              Voice assistant
            </h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            The assistant understands a short set of named commands — &ldquo;show today&apos;s medication&rdquo;,
            &ldquo;how many calls today?&rdquo;, &ldquo;find Ramesh Kumar&rdquo;. It never changes a prescription.
          </p>
          <div className="mt-4 border-t border-border pt-4">
            <AssistantSettings />
          </div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <header className="border-b border-border px-5 py-3">
          <h3 className="text-sm font-semibold text-ink">Connections</h3>
          <p className="text-xs text-muted">Honest status — what is live and what is still seeded.</p>
        </header>
        <ul className="divide-y divide-border">
          <li className="flex items-start gap-3 px-5 py-3.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint text-forest">
              <Database size={15} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">PostgreSQL</p>
              <p className="tnum text-xs text-muted">
                Connected locally · {counts.patients} patients, {counts.medicines} medicines, {counts.calls} calls,{" "}
                {counts.alerts} alerts
              </p>
            </div>
            <span className="chip chip-stable">Live</span>
          </li>
          <li className="flex items-start gap-3 px-5 py-3.5">
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full ${
                speech ? "bg-mint text-forest" : "bg-amber-soft text-amber"
              }`}
            >
              <Mic size={15} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">Wispr Flow</p>
              <p className="text-xs leading-relaxed text-muted">
                {speech
                  ? "Speech to text runs on the Wispr Flow API. A recording is sent for transcription and is not stored."
                  : "Key not set. Add WISPR_FLOW_API_KEY to turn on speech, or keep using typed commands."}
              </p>
            </div>
            <span className={`chip ${speech ? "chip-stable" : "chip-attention"}`}>
              {speech ? "Live" : "Key not set"}
            </span>
          </li>
          <li className="flex items-start gap-3 px-5 py-3.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-soft text-amber">
              <PhoneOff size={15} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">Telephony</p>
              <p className="text-xs leading-relaxed text-muted">
                {telephony
                  ? "Provider keys are present, but outbound calling is not wired up in this build."
                  : "No Exotel or Twilio account connected. No call is ever dialled; call history is seeded."}
              </p>
            </div>
            <span className="chip chip-attention">{telephony ? "Keys only" : "Not connected"}</span>
          </li>
        </ul>
      </section>

      <section className="rounded-[12px] border border-border bg-surface px-4 py-3.5">
        <h3 className="text-sm font-medium text-ink">What this demo does not do</h3>
        <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted">
          <li>· It does not dial real numbers or send SMS.</li>
          <li>· It does not let the assistant create, change or stop a medicine — only a clinician can.</li>
          <li>· It does not diagnose, and it does not replace a visit to the clinic.</li>
        </ul>
      </section>
    </div>
  );
}
