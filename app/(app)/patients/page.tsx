import Link from "next/link";
import { ChevronRight, SearchX } from "lucide-react";
import { getPatients } from "@/lib/queries";
import { requireCaregiver } from "@/lib/session";
import { relativeTime } from "@/lib/format";
import { AutoOpenAdd } from "@/components/add-patient";
import { PatientsToolbar } from "@/components/patients-toolbar";
import type { PatientStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "all", label: "Everyone" },
  { key: "attention", label: "Needs attention" },
  { key: "stable", label: "Stable" },
];

const STATUS_CHIP: Record<PatientStatus, string> = {
  stable: "chip chip-stable",
  attention: "chip chip-attention",
  critical: "chip chip-critical",
};

const STATUS_LABEL: Record<PatientStatus, string> = {
  stable: "Stable",
  attention: "Attention",
  critical: "Critical",
};

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").slice(0, 80);
  const filter = params.filter === "attention" || params.filter === "stable" ? params.filter : "all";
  const caregiver = await requireCaregiver();
  const patients = await getPatients(caregiver.id, { q, filter });

  const buildHref = (nextFilter: string) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (nextFilter !== "all") search.set("filter", nextFilter);
    const suffix = search.toString();
    return suffix ? `/patients?${suffix}` : "/patients";
  };

  return (
    <div className="space-y-5">
      <AutoOpenAdd />

      <section>
        <p className="eyebrow">People you look after</p>
        <h2 className="display mt-1.5 text-[2rem] leading-tight text-ink sm:text-[2.5rem]">Patients</h2>
        <p className="mt-1 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
          Each profile holds the contact details, the clinician-approved medication and every call the
          assistant has made.
        </p>
      </section>

      <section className="card p-4 sm:p-5">
        <PatientsToolbar initialQuery={q} filter={filter} total={patients.length} />

        <nav aria-label="Filter patients" className="mt-4 flex flex-wrap gap-1.5">
          {FILTERS.map((item) => {
            const active = filter === item.key;
            return (
              <Link
                key={item.key}
                href={buildHref(item.key)}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-9 items-center rounded-full px-3 text-[0.8125rem] font-medium transition-colors ${
                  active
                    ? "bg-forest text-white"
                    : "border border-border bg-surface text-muted hover:bg-bg hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {patients.length === 0 ? (
          <div className="mt-8 rounded-[12px] border border-dashed border-border-strong bg-bg/60 px-5 py-12 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-surface text-muted">
              <SearchX size={20} aria-hidden />
            </span>
            <p className="mt-3 text-sm font-medium text-ink">
              {q ? `No patient matches “${q}”` : "No patients in this view"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
              {q
                ? "Check the spelling, try the village name, or clear the search and browse the full list."
                : "Clear the filter, or add the person you are caring for."}
            </p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            <li className="hidden items-center gap-3 px-2 pb-2 text-xs uppercase tracking-[0.1em] text-faint md:grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,1.1fr)_120px_110px_20px]">
              <span>Patient</span>
              <span>Conditions</span>
              <span>Status</span>
              <span>Last contact</span>
              <span className="sr-only">Open</span>
            </li>
            {patients.map((patient) => (
              <li key={patient.id}>
                <Link
                  href={`/patients/${patient.id}`}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-[12px] px-2 py-3 transition-colors hover:bg-bg md:grid-cols-[minmax(0,1.35fr)_minmax(0,1.1fr)_120px_110px_20px]"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium text-ink group-hover:text-forest">
                      <span className="truncate">{patient.fullName}</span>
                      {patient.openAlerts > 0 && (
                        <span
                          className="tnum rounded-full bg-amber-soft px-1.5 text-[0.625rem] font-semibold leading-4 text-amber"
                          title={`${patient.openAlerts} open alerts`}
                        >
                          {patient.openAlerts}
                        </span>
                      )}
                    </p>
                    <p className="tnum truncate text-xs text-muted">
                      {patient.age} · {patient.village} · {patient.language}
                    </p>
                    <p className="truncate text-xs text-muted md:hidden">
                      {relativeTime(patient.lastContact)}
                    </p>
                  </div>

                  <p className="hidden truncate text-xs text-muted md:block">
                    {patient.conditions.length > 0 ? patient.conditions.join(", ") : "None recorded"}
                  </p>

                  <div className="justify-self-end md:justify-self-start">
                    <span className={STATUS_CHIP[patient.status]}>{STATUS_LABEL[patient.status]}</span>
                  </div>

                  <p className="tnum hidden whitespace-nowrap text-xs text-muted md:block">
                    {relativeTime(patient.lastContact)}
                  </p>

                  <ChevronRight
                    size={16}
                    className="hidden text-faint transition-transform group-hover:translate-x-0.5 md:block"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs leading-relaxed text-faint">
        Adding a patient records contact details only. Medication schedules and any change in treatment stay
        with the treating clinician.
      </p>
    </div>
  );
}
