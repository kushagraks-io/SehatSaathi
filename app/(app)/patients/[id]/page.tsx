import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CircleAlert,
  Phone,
  Pill,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { getPatient } from "@/lib/queries";
import { requireCaregiver } from "@/lib/session";
import { clockTime, dayLabel, duration, initials, relativeTime } from "@/lib/format";
import { PatientTabs } from "@/components/patient-tabs";
import type { CallOutcome, PatientStatus, TranscriptTurn } from "@/lib/types";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUS_CHIP: Record<PatientStatus, { className: string; label: string }> = {
  stable: { className: "chip chip-stable", label: "Stable" },
  attention: { className: "chip chip-attention", label: "Needs attention" },
  critical: { className: "chip chip-critical", label: "Critical" },
};

const OUTCOME: Record<CallOutcome, { className: string; label: string }> = {
  completed: { className: "chip chip-stable", label: "Completed" },
  scheduled: { className: "chip chip-neutral", label: "Scheduled" },
  unanswered: { className: "chip chip-attention", label: "Unanswered" },
  failed: { className: "chip chip-critical", label: "Failed" },
};

function Transcript({ turns }: { turns: TranscriptTurn[] }) {
  return (
    <div className="mt-3 space-y-2.5 rounded-[12px] bg-bg/70 p-3.5">
      {turns.map((turn, index) => (
        <div key={index} className="flex gap-2.5">
          <span
            className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[0.625rem] font-semibold ${
              turn.speaker === "assistant" ? "bg-forest text-white" : "bg-surface text-forest ring-1 ring-border"
            }`}
            aria-hidden
          >
            {turn.speaker === "assistant" ? "A" : "P"}
          </span>
          <p className="text-[0.8125rem] leading-relaxed text-ink">
            <span className="mr-1.5 text-xs uppercase tracking-wide text-faint">
              {turn.speaker === "assistant" ? "Assistant" : "Patient"}
            </span>
            {turn.text}
          </p>
        </div>
      ))}
    </div>
  );
}

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const caregiver = await requireCaregiver();
  const patient = await getPatient(caregiver.id, id);
  if (!patient) notFound();

  const status = STATUS_CHIP[patient.status];
  const verifiedMeds = patient.medicines.filter((medicine) => medicine.verified).length;
  const unverified = patient.medicines.filter((medicine) => !medicine.verified);
  const nextCall = patient.calls.find((call) => call.outcome === "scheduled");

  const overview = (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="card p-5">
        <h3 className="text-sm font-semibold tracking-tight text-ink">What we know</h3>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {patient.conditions.length > 0 ? (
            patient.conditions.map((condition) => (
              <span key={condition} className="chip chip-neutral">
                {condition}
              </span>
            ))
          ) : (
            <span className="text-sm text-muted">No conditions recorded.</span>
          )}
        </div>

        <h3 className="mt-6 text-sm font-semibold tracking-tight text-ink">Care notes</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {patient.notes || "No notes yet. Anything the caller should know goes here."}
        </p>

        <div className="mt-6 flex items-start gap-2.5 rounded-[12px] border border-border bg-bg/60 p-3.5">
          <CircleAlert size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden />
          <p className="text-xs leading-relaxed text-muted">
            SehatSaathi records what a patient says. It does not diagnose, and it cannot start, stop or change
            a medicine.
          </p>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-semibold tracking-tight text-ink">Contact</h3>
        <dl className="mt-3 space-y-3 text-sm">
          <div className="flex items-start gap-3">
            <Phone size={15} className="mt-0.5 text-faint" aria-hidden />
            <div>
              <dt className="text-xs text-muted">Patient's phone</dt>
              <dd className="tnum font-medium text-ink">{patient.phone}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldAlert size={15} className="mt-0.5 text-faint" aria-hidden />
            <div>
              <dt className="text-xs text-muted">{patient.relationship}</dt>
              <dd className="text-ink">
                {patient.caregiverName ?? "No family contact"}
                {patient.caregiverPhone && (
                  <span className="tnum block text-xs text-muted">{patient.caregiverPhone}</span>
                )}
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CalendarClock size={15} className="mt-0.5 text-faint" aria-hidden />
            <div>
              <dt className="text-xs text-muted">Next check-in</dt>
              <dd className="text-ink">
                {nextCall ? `${dayLabel(nextCall.scheduledFor)}, ${clockTime(nextCall.scheduledFor)}` : "Not scheduled"}
              </dd>
            </div>
          </div>
        </dl>

        <div className="mt-5 border-t border-border pt-4">
          <h4 className="text-xs font-semibold uppercase tracking-[0.1em] text-faint">Call preferences</h4>
          <p className="mt-1.5 text-sm text-ink">Speaks {patient.language}</p>
          <p className="mt-0.5 text-xs text-muted">
            Added {new Date(patient.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            {" · "}
            Last contact {relativeTime(patient.lastContact).toLowerCase()}
          </p>
        </div>
      </div>
    </div>
  );

  const medication = (
    <div className="space-y-3">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold tracking-tight text-ink">Clinician-approved schedule</h3>
          <span className="chip chip-neutral tnum">
            {verifiedMeds} of {patient.medicines.length} verified
          </span>
        </div>

        {patient.medicines.length === 0 ? (
          <div className="mt-4 rounded-[12px] border border-dashed border-border-strong bg-bg/60 px-4 py-9 text-center">
            <span className="mx-auto grid size-10 place-items-center rounded-full bg-surface text-muted">
              <Pill size={18} aria-hidden />
            </span>
            <p className="mt-2.5 text-sm font-medium text-ink">No medication on record</p>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
              A clinician has not confirmed any schedule for this patient. Nothing will be reminded until they do.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {patient.medicines.map((medicine) => (
              <li key={medicine.id} className="flex flex-wrap items-start gap-3 py-3.5">
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${
                    medicine.verified ? "bg-mint text-forest" : "bg-amber-soft text-amber"
                  }`}
                >
                  <Pill size={16} strokeWidth={1.8} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                    {medicine.name}
                    <span className="tnum text-xs font-normal text-muted">{medicine.dosage}</span>
                    {medicine.verified ? (
                      <span className="chip chip-stable">
                        <BadgeCheck size={12} aria-hidden />
                        Verified
                      </span>
                    ) : (
                      <span className="chip chip-attention">Awaiting clinician</span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {medicine.frequency}
                    {medicine.reminderTimes.length > 0 && (
                      <> · reminders at <span className="tnum">{medicine.reminderTimes.join(", ")}</span></>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-faint">Prescribed by {medicine.prescribedBy}</p>
                  {medicine.notes && <p className="mt-1 text-xs text-muted">{medicine.notes}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {unverified.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-[12px] border border-amber-line bg-amber-soft p-4">
          <TriangleAlert size={16} className="mt-0.5 shrink-0 text-amber" aria-hidden />
          <p className="text-xs leading-relaxed text-amber">
            {unverified.length === 1 ? "One medicine is" : `${unverified.length} medicines are`} waiting for a
            clinician's confirmation. Patients are never reminded about an unverified medicine.
          </p>
        </div>
      )}
    </div>
  );

  const calls = (
    <div className="card p-5">
      <h3 className="text-sm font-semibold tracking-tight text-ink">Every check-in call</h3>
      <p className="mt-0.5 text-xs leading-relaxed text-muted">
        Newest first. Transcripts are what the assistant heard, word for word.
      </p>

      {patient.calls.length === 0 ? (
        <div className="mt-4 rounded-[12px] border border-dashed border-border-strong bg-bg/60 px-4 py-10 text-center">
          <p className="text-sm font-medium text-ink">No calls yet</p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
            The first check-in call will appear here with its transcript and summary.
          </p>
        </div>
      ) : (
        <ol className="mt-4 space-y-3">
          {patient.calls.map((call) => (
            <li key={call.id} className="rounded-[12px] border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">
                  {dayLabel(call.scheduledFor)}
                  <span className="tnum ml-2 font-normal text-muted">{clockTime(call.scheduledFor)}</span>
                </p>
                <div className="flex items-center gap-2">
                  <span className={OUTCOME[call.outcome].className}>{OUTCOME[call.outcome].label}</span>
                  <span className="tnum text-xs text-faint">{duration(call.durationSeconds)}</span>
                </div>
              </div>

              {call.summary && <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink">{call.summary}</p>}
              {call.followUp && (
                <p className="mt-1 text-xs leading-relaxed text-muted">Follow-up: {call.followUp}</p>
              )}

              {call.transcript.length > 0 ? (
                <details className="group mt-1">
                  <summary className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-forest">
                    Read the transcript
                    <span className="text-faint transition-transform group-open:rotate-90" aria-hidden>
                      ›
                    </span>
                  </summary>
                  <Transcript turns={call.transcript} />
                </details>
              ) : (
                <p className="mt-2 text-xs text-faint">No conversation was recorded.</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <Link
        href="/patients"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={15} aria-hidden />
        All patients
      </Link>

      <section className="card p-5">
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-mint text-lg font-semibold text-forest">
            {initials(patient.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="display text-[2rem] leading-none text-ink">{patient.fullName}</h2>
              <span className={status.className}>{status.label}</span>
            </div>
            <p className="tnum mt-1.5 text-sm text-muted">
              {patient.age} years
              {patient.gender ? ` · ${patient.gender}` : ""} · {patient.village} · speaks {patient.language}
            </p>
          </div>
          <div className="tnum flex gap-4 rounded-[12px] bg-bg px-4 py-2.5 text-center">
            <div>
              <p className="text-lg font-semibold leading-none text-ink">{patient.openAlerts}</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-muted">Open alerts</p>
            </div>
            <div className="w-px bg-border" />
            <div>
              <p className="text-lg font-semibold leading-none text-ink">{patient.medicines.length}</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-muted">Medicines</p>
            </div>
            <div className="w-px bg-border" />
            <div>
              <p className="text-lg font-semibold leading-none text-ink">{patient.calls.length}</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-muted">Calls</p>
            </div>
          </div>
        </div>
      </section>

      <PatientTabs
        overview={overview}
        medication={medication}
        calls={calls}
        counts={{ medication: patient.medicines.length, calls: patient.calls.length }}
      />
    </div>
  );
}
