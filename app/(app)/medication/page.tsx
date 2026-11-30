import Link from "next/link";
import { Clock, Moon, Pill, ShieldCheck, Sun, Sunrise } from "lucide-react";
import { getMedicationSchedule } from "@/lib/queries";
import { requireCaregiver } from "@/lib/session";
import type { MedicationEntry } from "@/lib/types";

export const dynamic = "force-dynamic";

type SlotKey = "morning" | "afternoon" | "evening" | "anytime";

const SLOTS: { key: SlotKey; label: string; range: string; Icon: typeof Sunrise }[] = [
  { key: "morning", label: "Morning", range: "Before 12 pm", Icon: Sunrise },
  { key: "afternoon", label: "Afternoon", range: "12 pm – 5 pm", Icon: Sun },
  { key: "evening", label: "Evening", range: "After 5 pm", Icon: Moon },
  { key: "anytime", label: "Any time", range: "When needed", Icon: Clock },
];

function toMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function slotFor(time: string): SlotKey {
  const minutes = toMinutes(time);
  if (minutes === null) return "anytime";
  if (minutes < 12 * 60) return "morning";
  if (minutes < 17 * 60) return "afternoon";
  return "evening";
}

function clock(time: string): string {
  const minutes = toMinutes(time);
  if (minutes === null) return time;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const suffix = hours >= 12 ? "pm" : "am";
  const display = hours % 12 === 0 ? 12 : hours % 12;
  return rest === 0 ? `${display} ${suffix}` : `${display}:${String(rest).padStart(2, "0")} ${suffix}`;
}

export default async function MedicationPage() {
  const caregiver = await requireCaregiver();
  const schedule = await getMedicationSchedule(caregiver.id);

  const doses = schedule.flatMap((entry) =>
    entry.reminderTimes.length > 0
      ? entry.reminderTimes.map((time) => ({ entry, time }))
      : [{ entry, time: "" }],
  );

  const bySlot = SLOTS.map((slot) => ({
    ...slot,
    doses: doses
      .filter((dose) => slotFor(dose.time) === slot.key)
      .sort((a, b) => (toMinutes(a.time) ?? 9999) - (toMinutes(b.time) ?? 9999) || a.entry.patientName.localeCompare(b.entry.patientName)),
  })).filter((slot) => slot.doses.length > 0);

  const unverified = schedule.filter((entry) => !entry.verified);
  const patients = new Set(schedule.map((entry) => entry.patientId)).size;

  return (
    <div className="space-y-5">
      <section>
        <p className="eyebrow">Today · {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</p>
        <h2 className="display mt-1.5 text-[2rem] leading-tight text-ink sm:text-[2.5rem]">Medication schedule</h2>
        <p className="mt-1 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
          {doses.length} {doses.length === 1 ? "reminder" : "reminders"} across {patients}{" "}
          {patients === 1 ? "patient" : "patients"}. The assistant reads these aloud; it never adds, stops or
          changes a medicine.
        </p>
      </section>

      <div className="flex items-start gap-3 rounded-[12px] border border-mint-deep bg-mint/50 px-4 py-3">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-forest" aria-hidden />
        <p className="text-sm leading-relaxed text-forest-deep">
          Every schedule below was entered from a clinician&apos;s prescription. If a dose looks wrong, call the
          clinic — the assistant will not edit it.
        </p>
      </div>

      {schedule.length === 0 ? (
        <section className="rounded-[12px] border border-dashed border-border-strong bg-bg/60 px-5 py-12 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-surface text-muted">
            <Pill size={20} aria-hidden />
          </span>
          <p className="mt-3 text-sm font-medium text-ink">No medication on record</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
            A clinician adds the schedule during a visit. Once it is recorded, reminders appear here and the
            assistant can read them over the phone.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {bySlot.map((slot) => (
            <section key={slot.key} className="card overflow-hidden">
              <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-full bg-mint text-forest">
                    <slot.Icon size={16} aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{slot.label}</h3>
                    <p className="text-xs text-muted">{slot.range}</p>
                  </div>
                </div>
                <span className="tnum chip chip-neutral">
                  {slot.doses.length} {slot.doses.length === 1 ? "dose" : "doses"}
                </span>
              </header>

              <ul className="divide-y divide-border">
                {slot.doses.map(({ entry, time }, index) => (
                  <DoseRow key={`${entry.id}-${time}-${index}`} entry={entry} time={time} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {unverified.length > 0 && (
        <section className="rounded-[12px] border border-amber-line bg-amber-soft px-4 py-3.5">
          <p className="text-sm font-medium text-amber">
            {unverified.length} {unverified.length === 1 ? "schedule is" : "schedules are"} waiting for clinician
            confirmation
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber">
            {unverified.map((entry) => `${entry.name} (${entry.patientName})`).join(", ")} — the assistant will not
            remind for these until a clinician ticks them off.
          </p>
        </section>
      )}

      <p className="text-xs leading-relaxed text-faint">
        Reminder times are local to each patient&apos;s household. Calls go out in the patient&apos;s language when
        telephony is connected.
      </p>
    </div>
  );
}

function DoseRow({ entry, time }: { entry: MedicationEntry; time: string }) {
  return (
    <li className="px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 sm:grid sm:grid-cols-[72px_minmax(0,1fr)_auto] sm:items-center">
        <p className="tnum order-1 text-sm font-medium text-forest sm:order-none">
          {time ? clock(time) : "As needed"}
        </p>

        <div className="order-3 min-w-0 basis-full sm:order-none sm:basis-auto">
          <p className="text-sm font-medium text-ink">
            {entry.name} <span className="font-normal text-muted">· {entry.dosage}</span>
          </p>
          <p className="mt-0.5 text-xs">
            <Link
              href={`/patients/${entry.patientId}`}
              className="font-medium text-forest underline decoration-forest/25 underline-offset-2 hover:decoration-forest"
            >
              {entry.patientName}
            </Link>
          </p>
          <p className="tnum mt-0.5 text-xs text-muted">
            {entry.village} · {entry.frequency} · {entry.prescribedBy}
          </p>
        </div>

        <div className="order-2 sm:order-none">
          {entry.verified ? (
            <span className="chip chip-stable">
              <ShieldCheck size={12} aria-hidden />
              Clinician confirmed
            </span>
          ) : (
            <span className="chip chip-attention">Awaiting clinician</span>
          )}
        </div>
      </div>

      {entry.notes && <p className="mt-1.5 text-xs leading-relaxed text-faint">{entry.notes}</p>}
    </li>
  );
}
