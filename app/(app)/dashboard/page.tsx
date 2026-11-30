import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  PhoneCall,
  TriangleAlert,
  Users,
} from "lucide-react";
import { getDashboardSummary } from "@/lib/queries";
import { requireCaregiver } from "@/lib/session";
import { clockTime, dayLabel, duration, greeting, relativeTime } from "@/lib/format";
import type { ActivityRow, AttentionRow, CallOutcome } from "@/lib/types";

export const dynamic = "force-dynamic";

const OUTCOME_LABEL: Record<CallOutcome, string> = {
  completed: "Completed",
  scheduled: "Scheduled",
  unanswered: "Unanswered",
  failed: "Failed",
};

const OUTCOME_CLASS: Record<CallOutcome, string> = {
  completed: "chip chip-stable",
  scheduled: "chip chip-neutral",
  unanswered: "chip chip-attention",
  failed: "chip chip-critical",
};

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone,
  href,
}: {
  label: string;
  value: number;
  sub: string;
  icon: typeof Users;
  tone: "forest" | "emerald" | "amber";
  href: string;
}) {
  const toneClass =
    tone === "amber" ? "bg-amber-soft text-amber" : tone === "emerald" ? "bg-mint text-emerald" : "bg-bg text-forest";
  return (
    <Link
      href={href}
      className="card group flex flex-col gap-3 p-5 transition-colors hover:border-border-strong hover:bg-surface"
    >
      <div className="flex items-center justify-between">
        <span className={`grid size-9 place-items-center rounded-[10px] ${toneClass}`}>
          <Icon size={17} strokeWidth={1.8} aria-hidden />
        </span>
        <ChevronRight size={16} className="text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
      </div>
      <div>
        <p className="tnum text-[2rem] font-semibold leading-none tracking-tight text-ink">{value}</p>
        <p className="mt-1.5 text-sm font-medium text-ink">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{sub}</p>
      </div>
    </Link>
  );
}

function AttentionTable({ rows }: { rows: AttentionRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="mt-6 rounded-[12px] border border-dashed border-border-strong bg-bg/60 px-5 py-10 text-center">
        <p className="text-sm font-medium text-ink">Nobody needs you right now.</p>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
          Every patient is stable and no call has flagged a concern. New alerts appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <ul className="divide-y divide-border border-t border-border sm:hidden">
        {rows.map((row) => (
          <li key={row.id} className="py-3">
            <Link href={`/patients/${row.id}`} className="group block">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink group-hover:text-forest">{row.fullName}</p>
                  <p className="tnum text-xs text-muted">
                    {row.age} · {row.village}
                  </p>
                </div>
                <span
                  className={
                    row.priority === "high"
                      ? "chip chip-critical"
                      : row.priority === "medium"
                        ? "chip chip-attention"
                        : "chip chip-neutral"
                  }
                >
                  {row.priority === "high" ? "High" : row.priority === "medium" ? "Medium" : "Low"}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-snug text-muted">{row.issue}</p>
              <p className="tnum mt-1 text-xs text-faint">Last contact {relativeTime(row.lastContact)}</p>
            </Link>
          </li>
        ))}
      </ul>

      <table className="hidden w-full min-w-[560px] border-collapse text-left sm:table">
        <thead>
          <tr className="text-xs uppercase tracking-[0.1em] text-faint">
            <th scope="col" className="pb-2 pr-3 font-semibold">Patient</th>
            <th scope="col" className="pb-2 pr-3 font-semibold">What happened</th>
            <th scope="col" className="pb-2 pr-3 font-semibold">Priority</th>
            <th scope="col" className="pb-2 pr-3 font-semibold">Last contact</th>
            <th scope="col" className="pb-2 font-semibold"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="group border-t border-border align-top">
              <td className="py-3 pr-3">
                <Link href={`/patients/${row.id}`} className="block focus-visible:outline-offset-4">
                  <span className="block text-sm font-medium text-ink group-hover:text-forest">{row.fullName}</span>
                  <span className="tnum block text-xs text-muted">{row.age} · {row.village}</span>
                </Link>
              </td>
              <td className="max-w-[280px] py-3 pr-3 text-sm leading-snug text-muted">{row.issue}</td>
              <td className="py-3 pr-3">
                <span
                  className={
                    row.priority === "high"
                      ? "chip chip-critical"
                      : row.priority === "medium"
                        ? "chip chip-attention"
                        : "chip chip-neutral"
                  }
                >
                  {row.priority === "high" ? "High" : row.priority === "medium" ? "Medium" : "Low"}
                </span>
              </td>
              <td className="tnum whitespace-nowrap py-3 pr-3 text-sm text-muted">
                {relativeTime(row.lastContact)}
              </td>
              <td className="py-3 text-right">
                <Link
                  href={`/patients/${row.id}`}
                  className="inline-grid size-8 place-items-center rounded-full text-faint transition-colors group-hover:bg-mint group-hover:text-forest"
                  aria-label={`Open ${row.fullName}`}
                >
                  <ChevronRight size={16} aria-hidden />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ActivityList({ rows }: { rows: ActivityRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="mt-5 rounded-[12px] border border-dashed border-border-strong bg-bg/60 px-4 py-9 text-center">
        <p className="text-sm font-medium text-ink">No calls yet</p>
        <p className="mx-auto mt-1 max-w-[240px] text-xs leading-relaxed text-muted">
          Once the assistant starts calling, every conversation appears here with its summary.
        </p>
      </div>
    );
  }

  return (
    <ul className="mt-2 divide-y divide-border">
      {rows.map((row) => (
        <li key={row.id}>
          <Link
            href={`/patients/${row.patientId}`}
            className="group -mx-2 flex gap-3 rounded-[12px] px-2 py-3 transition-colors hover:bg-bg"
          >
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-bg text-forest group-hover:bg-mint">
              <PhoneCall size={14} strokeWidth={1.8} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-medium text-ink">{row.patientName}</span>
                <span className={OUTCOME_CLASS[row.outcome]}>{OUTCOME_LABEL[row.outcome]}</span>
              </span>
              <span className="mt-0.5 line-clamp-2 block text-xs text-muted">
                {row.summary ?? `${row.language} · ${row.outcome === "scheduled" ? "planned" : "no conversation"}`}
              </span>
              <span className="tnum mt-0.5 block text-xs text-faint">
                {dayLabel(row.at)} · {clockTime(row.at)}
                {row.durationSeconds ? ` · ${duration(row.durationSeconds)}` : ""}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function DashboardPage() {
  const caregiver = await requireCaregiver();
  const summary = await getDashboardSummary(caregiver.id);
  const dateLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{dateLabel}</p>
          <h2 className="display mt-1.5 text-[2rem] leading-tight text-ink sm:text-[2.5rem]">
            {greeting()}, {caregiver.name.split(" ")[0]}.
          </h2>
          <p className="mt-1 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
            {summary.needsAttention > 0
              ? `${summary.needsAttention} ${summary.needsAttention === 1 ? "patient needs" : "patients need"} a look before lunch. Start with the list below.`
              : "Everyone is stable today. Your calls are running on schedule."}
          </p>
        </div>
        <Link
          href="/patients?filter=attention"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-forest underline decoration-forest/25 underline-offset-4 hover:decoration-forest"
        >
          Review who needs attention
          <ArrowRight size={15} aria-hidden />
        </Link>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Total patients"
          value={summary.totalPatients}
          sub="Everyone under your care"
          icon={Users}
          tone="forest"
          href="/patients"
        />
        <StatCard
          label="Calls completed today"
          value={summary.callsToday}
          sub={
            summary.scheduledToday > 0
              ? `${summary.scheduledToday} more scheduled later today`
              : "All of today's calls are done"
          }
          icon={PhoneCall}
          tone="emerald"
          href="/calls"
        />
        <StatCard
          label="Needs attention"
          value={summary.needsAttention}
          sub="Unresolved alerts and flagged patients"
          icon={TriangleAlert}
          tone="amber"
          href="/patients?filter=attention"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="card min-w-0 overflow-hidden p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-ink">Needs attention</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Ranked by urgency, then by how recently it was reported.
              </p>
            </div>
            <span className="chip chip-neutral tnum">{summary.attention.length}</span>
          </div>
          <AttentionTable rows={summary.attention} />
        </section>

        <section className="card min-w-0 overflow-hidden p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-ink">Recent voice activity</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                The last six check-ins, newest first.
              </p>
            </div>
            <Link
              href="/calls"
              className="inline-flex items-center gap-1 text-xs font-medium text-forest underline decoration-forest/25 underline-offset-4 hover:decoration-forest"
            >
              All calls
              <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
          <ActivityList rows={summary.activity} />
        </section>
      </div>

      <section className="rounded-[16px] border border-mint-deep bg-mint/50 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <p className="eyebrow">Voice first</p>
          <p className="mt-1.5 max-w-xl text-[0.9375rem] leading-relaxed text-ink">
            Skip the clicking. Tap <span className="font-medium">Ask</span> in the header and say
            “show patients who need attention”, or type it if the microphone is busy.
          </p>
        </div>
        <p className="mt-3 shrink-0 rounded-[12px] border border-mint-deep bg-surface px-3 py-2 text-xs text-muted sm:mt-0">
          Works with the real microphone in Chrome and Edge
        </p>
      </section>
    </div>
  );
}
