"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BellRing, Check, CheckCheck, Loader2, RotateCcw, ShieldAlert } from "lucide-react";
import { relativeTime } from "@/lib/format";
import type { AlertPriority, AlertRow, AlertStatus } from "@/lib/types";

const PRIORITY: Record<AlertPriority, { label: string; chip: string }> = {
  high: { label: "High", chip: "chip chip-critical" },
  medium: { label: "Medium", chip: "chip chip-attention" },
  low: { label: "Low", chip: "chip chip-neutral" },
};

const STATUS: Record<AlertStatus, { label: string; chip: string }> = {
  open: { label: "Open", chip: "chip chip-attention" },
  acknowledged: { label: "Acknowledged", chip: "chip chip-neutral" },
  resolved: { label: "Resolved", chip: "chip chip-stable" },
};

type Filter = "open" | "resolved" | "all";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
  { key: "all", label: "Everything" },
];

function matches(row: AlertRow, filter: Filter): boolean {
  if (filter === "open") return row.status !== "resolved";
  if (filter === "resolved") return row.status === "resolved";
  return true;
}

function statusLine(row: AlertRow): string {
  if (row.resolvedAt) return `Resolved ${relativeTime(row.resolvedAt).toLowerCase()}`;
  if (row.acknowledgedAt) return `Acknowledged ${relativeTime(row.acknowledgedAt).toLowerCase()}`;
  return `Raised ${relativeTime(row.createdAt).toLowerCase()}`;
}

export function AlertsView({ initialAlerts }: { initialAlerts: AlertRow[] }) {
  const [rows, setRows] = useState(initialAlerts);
  const [filter, setFilter] = useState<Filter>("open");
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState("");

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 8000);
    return () => clearTimeout(timer);
  }, [error]);

  const visible = useMemo(() => rows.filter((row) => matches(row, filter)), [rows, filter]);
  const counts = useMemo(
    () => ({
      open: rows.filter((row) => row.status !== "resolved").length,
      high: rows.filter((row) => row.status !== "resolved" && row.priority === "high").length,
      resolved: rows.filter((row) => row.status === "resolved").length,
      all: rows.length,
    }),
    [rows],
  );

  const setStatus = async (row: AlertRow, status: AlertStatus) => {
    if (pending[row.id]) return;
    const previous = rows;
    const optimistic: AlertRow =
      status === "open"
        ? { ...row, status, acknowledgedAt: null, resolvedAt: null }
        : status === "acknowledged"
          ? { ...row, status, acknowledgedAt: row.acknowledgedAt ?? new Date().toISOString() }
          : { ...row, status, resolvedAt: new Date().toISOString() };

    setRows((current) => current.map((item) => (item.id === row.id ? optimistic : item)));
    setPending((current) => ({ ...current, [row.id]: true }));
    setError(null);

    try {
      const response = await fetch(`/api/alerts/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setRows(previous);
        setError(
          typeof data?.error === "string"
            ? `${data.error} The alert was put back as it was.`
            : "The alert could not be updated, so it was put back as it was.",
        );
        return;
      }
      setRows((current) =>
        current.map((item) =>
          item.id === row.id
            ? {
                ...item,
                status: data.status as AlertStatus,
                acknowledgedAt: data.acknowledgedAt ?? null,
                resolvedAt: data.resolvedAt ?? null,
              }
            : item,
        ),
      );
      setLiveMessage(
        `${row.patientName}: ${row.reason} is now ${status === "open" ? "open" : status}.`,
      );
    } catch {
      setRows(previous);
      setError("The server could not be reached, so the alert was put back as it was. Try again.");
    } finally {
      setPending((current) => {
        const next = { ...current };
        delete next[row.id];
        return next;
      });
    }
  };

  return (
    <div className="space-y-5">
      <section>
        <p className="eyebrow">What needs you</p>
        <h2 className="display mt-1.5 text-[2rem] leading-tight text-ink sm:text-[2.5rem]">Alerts</h2>
        <p className="mt-1 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
          Raised when a reminder goes unanswered, a reading is out of range or a patient asks for help. Nothing
          flashes; everything waits for a person.
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="card px-4 py-3">
          <p className="text-xs text-muted">Waiting on you</p>
          <p className="tnum mt-1 text-2xl font-semibold text-ink">{counts.open}</p>
        </div>
        <div className="card px-4 py-3">
          <p className="text-xs text-muted">High priority</p>
          <p className={`tnum mt-1 text-2xl font-semibold ${counts.high > 0 ? "text-critical" : "text-ink"}`}>
            {counts.high}
          </p>
        </div>
        <div className="card col-span-2 px-4 py-3 sm:col-span-1">
          <p className="text-xs text-muted">Resolved</p>
          <p className="tnum mt-1 text-2xl font-semibold text-ink">{counts.resolved}</p>
        </div>
      </div>

      <nav aria-label="Filter alerts" className="flex flex-wrap gap-1.5">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              aria-pressed={active}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-medium transition-colors ${
                active
                  ? "bg-forest text-white"
                  : "border border-border bg-surface text-muted hover:bg-bg hover:text-ink"
              }`}
            >
              {item.label}
              <span className={`tnum text-xs ${active ? "text-white/70" : "text-faint"}`}>
                {item.key === "open" ? counts.open : item.key === "resolved" ? counts.resolved : counts.all}
              </span>
            </button>
          );
        })}
      </nav>

      {error && (
        <p
          role="alert"
          className="rounded-[12px] border border-critical-line bg-critical-soft px-4 py-3 text-sm leading-relaxed text-critical"
        >
          {error}
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {liveMessage}
      </p>

      {visible.length === 0 ? (
        <section className="rounded-[12px] border border-dashed border-border-strong bg-bg/60 px-5 py-12 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-surface text-muted">
            {filter === "open" ? <CheckCheck size={20} aria-hidden /> : <BellRing size={20} aria-hidden />}
          </span>
          <p className="mt-3 text-sm font-medium text-ink">
            {filter === "open" ? "Nothing is waiting on you" : "Nothing here yet"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
            {filter === "open"
              ? "Every alert has been resolved. New ones appear here the moment a call goes wrong."
              : "Switch the filter to see the rest of the alert history."}
          </p>
        </section>
      ) : (
        <ul className="space-y-2.5">
          {visible.map((row) => {
            const busy = Boolean(pending[row.id]);
            return (
              <li
                key={row.id}
                className={`card p-4 transition-opacity sm:p-5 ${busy ? "opacity-70" : ""} ${
                  row.status === "resolved" ? "border-border" : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={PRIORITY[row.priority].chip}>
                        <ShieldAlert size={12} aria-hidden />
                        {PRIORITY[row.priority].label}
                      </span>
                      <span className={STATUS[row.status].chip}>{STATUS[row.status].label}</span>
                      <span className="text-xs text-faint">{statusLine(row)}</span>
                    </div>
                    <h3 className="mt-2 text-[0.9375rem] font-medium text-ink">{row.reason}</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      <Link
                        href={`/patients/${row.patientId}`}
                        className="font-medium text-forest underline decoration-forest/25 underline-offset-2 hover:decoration-forest"
                      >
                        {row.patientName}
                      </Link>
                      {row.village ? ` · ${row.village}` : ""}
                      {row.assigneeName ? ` · assigned to ${row.assigneeName}` : ""}
                    </p>
                    {row.detail && (
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{row.detail}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {row.status === "open" && (
                      <button
                        type="button"
                        className="btn btn-ghost h-9 min-h-9 px-3 text-[0.8125rem]"
                        onClick={() => void setStatus(row, "acknowledged")}
                        disabled={busy}
                      >
                        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Check size={14} aria-hidden />}
                        Acknowledge
                      </button>
                    )}
                    {row.status !== "resolved" && (
                      <button
                        type="button"
                        className="btn btn-primary h-9 min-h-9 px-3 text-[0.8125rem]"
                        onClick={() => void setStatus(row, "resolved")}
                        disabled={busy}
                      >
                        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <CheckCheck size={14} aria-hidden />}
                        Resolve
                      </button>
                    )}
                    {row.status === "resolved" && (
                      <button
                        type="button"
                        className="btn btn-ghost h-9 min-h-9 px-3 text-[0.8125rem]"
                        onClick={() => void setStatus(row, "open")}
                        disabled={busy}
                      >
                        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <RotateCcw size={14} aria-hidden />}
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-xs leading-relaxed text-faint">
        Acknowledging claims the alert for you; resolving records that the patient was helped. Both write to the
        shared record, so the next shift sees who did what.
      </p>
    </div>
  );
}
