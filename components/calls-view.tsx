"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Info,
  Loader2,
  MessageSquareText,
  PhoneCall,
  PhoneMissed,
  PhoneOff,
  PhoneOutgoing,
  X,
} from "lucide-react";
import { relativeTime } from "@/lib/format";
import type { CallFeedItem, CallOutcome } from "@/lib/types";

const OUTCOMES: Record<
  CallOutcome,
  { label: string; chip: string; Icon: typeof PhoneCall }
> = {
  completed: { label: "Completed", chip: "chip chip-stable", Icon: PhoneCall },
  scheduled: { label: "Scheduled", chip: "chip chip-neutral", Icon: CalendarClock },
  unanswered: { label: "Unanswered", chip: "chip chip-attention", Icon: PhoneMissed },
  failed: { label: "Failed", chip: "chip chip-critical", Icon: PhoneOff },
};

const FILTERS: { key: CallOutcome | "all"; label: string }[] = [
  { key: "all", label: "All calls" },
  { key: "completed", label: "Completed" },
  { key: "scheduled", label: "Scheduled" },
  { key: "unanswered", label: "Unanswered" },
  { key: "failed", label: "Failed" },
];

function dayKey(value: string): string {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(value: string): string {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(value) === dayKey(today.toISOString())) return "Today";
  if (dayKey(value) === dayKey(yesterday.toISOString())) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function clock(value: string): string {
  return new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function duration(seconds: number | null): string {
  if (!seconds) return "—";
  const mins = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${mins}m ${String(rest).padStart(2, "0")}s`;
}

export function CallsView({ calls }: { calls: CallFeedItem[] }) {
  const [filter, setFilter] = useState<CallOutcome | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(calls[0]?.id ?? null);
  const [confirming, setConfirming] = useState(false);
  const [callState, setCallState] = useState<"idle" | "pending">("idle");
  const [callNotice, setCallNotice] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const filtered = useMemo(
    () => (filter === "all" ? calls : calls.filter((call) => call.outcome === filter)),
    [calls, filter],
  );

  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!filtered.some((call) => call.id === selectedId)) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  const selected = filtered.find((call) => call.id === selectedId) ?? null;

  const grouped = useMemo(() => {
    const groups: { key: string; label: string; items: CallFeedItem[] }[] = [];
    for (const call of filtered) {
      const at = call.completedAt ?? call.scheduledFor;
      const key = dayKey(at);
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.items.push(call);
      else groups.push({ key, label: dayLabel(at), items: [call] });
    }
    return groups;
  }, [filtered]);

  useEffect(() => {
    if (!confirming) return;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && callState === "idle") setConfirming(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming, callState]);

  const startCall = async () => {
    if (!selected) return;
    setCallState("pending");
    setCallNotice(null);
    try {
      const response = await fetch("/api/calls/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: selected.patientId }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setCallNotice(
          typeof data?.error === "string"
            ? data.error
            : "The call could not be placed. Nothing was dialled and the history is unchanged.",
        );
        return;
      }
      setCallNotice("The call was handed to the telephony provider.");
    } catch {
      setCallNotice("The server could not be reached. Nothing was dialled — check the connection and try again.");
    } finally {
      setCallState("idle");
    }
  };

  return (
    <div className="space-y-5">
      <section>
        <p className="eyebrow">Every conversation</p>
        <h2 className="display mt-1.5 text-[2rem] leading-tight text-ink sm:text-[2.5rem]">Voice calls</h2>
        <p className="mt-1 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
          What the assistant said, what the patient answered, and what to follow up on. Tap a call to read the
          transcript.
        </p>
      </section>

      <div className="flex items-start gap-3 rounded-[12px] border border-amber-line bg-amber-soft px-4 py-3">
        <Info size={17} className="mt-0.5 shrink-0 text-amber" aria-hidden />
        <p className="text-sm leading-relaxed text-amber">
          Demo data: no number has actually been dialled in this workspace. Call history below is seeded so you can
          see the real screens.
        </p>
      </div>

      <nav aria-label="Filter calls" className="flex flex-wrap gap-1.5">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          const count = item.key === "all" ? calls.length : calls.filter((call) => call.outcome === item.key).length;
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
              <span className={`tnum text-xs ${active ? "text-white/70" : "text-faint"}`}>{count}</span>
            </button>
          );
        })}
      </nav>

      {calls.length === 0 ? (
        <EmptyState
          title="No calls yet"
          body="When the assistant calls the first patient, the conversation lands here with its transcript."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={`No ${OUTCOMES[filter as CallOutcome].label.toLowerCase()} calls`}
          body="Switch back to all calls to see the rest of the history."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
          <section aria-label="Call history" className="card overflow-hidden">
            <div className="max-h-none overflow-y-auto lg:max-h-[70vh]">
              {grouped.map((group) => (
                <div key={group.key}>
                  <p className="border-b border-border bg-bg px-4 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-faint">
                    {group.label}
                  </p>
                  <ul className="divide-y divide-border">
                    {group.items.map((call) => {
                      const meta = OUTCOMES[call.outcome];
                      const at = call.completedAt ?? call.scheduledFor;
                      const active = call.id === selectedId;
                      return (
                        <li key={call.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedId(call.id)}
                            aria-current={active ? "true" : undefined}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                              active ? "bg-mint/60" : "hover:bg-bg"
                            }`}
                          >
                            <span
                              className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${
                                call.outcome === "completed"
                                  ? "bg-mint text-forest"
                                  : call.outcome === "failed"
                                    ? "bg-critical-soft text-critical"
                                    : call.outcome === "unanswered"
                                      ? "bg-amber-soft text-amber"
                                      : "bg-[#f1f4f2] text-muted"
                              }`}
                            >
                              <meta.Icon size={15} aria-hidden />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-baseline justify-between gap-2">
                                <span className="truncate text-sm font-medium text-ink">{call.patientName}</span>
                                <span className="tnum shrink-0 text-xs text-faint">{clock(at)}</span>
                              </span>
                              <span className="mt-0.5 block text-xs leading-snug text-muted line-clamp-2">
                                {call.summary ?? (call.outcome === "scheduled" ? "Reminder queued" : "No summary recorded")}
                              </span>
                              <span className="mt-1 block text-[0.6875rem] text-faint">
                                {meta.label} · {call.language}
                                {call.durationSeconds ? ` · ${duration(call.durationSeconds)}` : ""}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {selected && (
            <section aria-label={`Call with ${selected.patientName}`} className="card p-4 sm:p-5 lg:sticky lg:top-20">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted">
                    {dayLabel(selected.completedAt ?? selected.scheduledFor)} ·{" "}
                    <span className="tnum">{clock(selected.completedAt ?? selected.scheduledFor)}</span>
                  </p>
                  <h3 className="mt-0.5 truncate text-lg font-semibold text-ink">
                    <Link
                      href={`/patients/${selected.patientId}`}
                      className="underline decoration-transparent underline-offset-4 transition-colors hover:text-forest hover:decoration-forest/30"
                    >
                      {selected.patientName}
                    </Link>
                  </h3>
                  <p className="tnum text-xs text-muted">
                    {selected.village} · {selected.language} · {duration(selected.durationSeconds)}
                  </p>
                </div>
                <span className={OUTCOMES[selected.outcome].chip}>{OUTCOMES[selected.outcome].label}</span>
              </div>

              {selected.summary && (
                <div className="mt-4 rounded-[12px] border border-border bg-bg/60 px-3.5 py-3">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-faint">Summary</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink">{selected.summary}</p>
                </div>
              )}

              {selected.followUp && (
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  <span className="font-medium text-ink">Follow-up: </span>
                  {selected.followUp}
                </p>
              )}

              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <MessageSquareText size={14} className="text-faint" aria-hidden />
                  <h4 className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-faint">Transcript</h4>
                </div>

                {selected.transcript.length === 0 ? (
                  <p className="mt-2 rounded-[12px] border border-dashed border-border-strong px-3.5 py-4 text-xs leading-relaxed text-muted">
                    {selected.outcome === "scheduled"
                      ? "This reminder has not gone out yet, so there is nothing to transcribe."
                      : "No transcript was stored for this call."}
                  </p>
                ) : (
                  <ol className="mt-2 space-y-2">
                    {selected.transcript.map((turn, index) => (
                      <li
                        key={`${turn.speaker}-${index}`}
                        className={`flex ${turn.speaker === "assistant" ? "justify-start" : "justify-end"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-[12px] px-3 py-2 text-sm leading-relaxed ${
                            turn.speaker === "assistant"
                              ? "border border-border bg-bg/70 text-ink"
                              : "bg-mint text-forest-deep"
                          }`}
                        >
                          <p
                            className={`mb-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] ${
                              turn.speaker === "assistant" ? "text-muted" : "text-forest"
                            }`}
                          >
                            {turn.speaker === "assistant" ? "Assistant" : "Patient"}
                          </p>
                          {turn.text}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setCallNotice(null);
                    setConfirming(true);
                  }}
                >
                  <PhoneOutgoing size={16} aria-hidden />
                  Call this patient
                </button>
                <p className="text-xs leading-relaxed text-faint">
                  Last activity {relativeTime(selected.completedAt ?? selected.scheduledFor)}
                </p>
              </div>

              {callNotice && (
                <p
                  role="alert"
                  className="mt-3 rounded-[12px] border border-amber-line bg-amber-soft px-3.5 py-2.5 text-sm leading-relaxed text-amber"
                >
                  {callNotice}
                </p>
              )}
            </section>
          )}
        </div>
      )}

      {confirming && selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="call-confirm-title"
            className="w-full max-w-md rounded-[16px] border border-border bg-surface p-5 shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 id="call-confirm-title" className="text-base font-semibold text-ink">
                Call {selected.patientName}?
              </h3>
              <button
                type="button"
                className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-bg hover:text-ink"
                onClick={() => setConfirming(false)}
                aria-label="Close"
              >
                <X size={16} aria-hidden />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              The assistant will ring {selected.patientName}&apos;s number and read today&apos;s clinician-approved
              reminders in {selected.language}.
            </p>

            {callNotice && (
              <p role="alert" className="mt-3 rounded-[12px] border border-amber-line bg-amber-soft px-3 py-2 text-xs leading-relaxed text-amber">
                {callNotice}
              </p>
            )}

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                ref={cancelRef}
                className="btn btn-ghost"
                onClick={() => setConfirming(false)}
                disabled={callState === "pending"}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void startCall()}
                disabled={callState === "pending"}
              >
                {callState === "pending" ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                    Placing call…
                  </>
                ) : (
                  <>
                    <PhoneCall size={16} aria-hidden />
                    Place call
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <section className="rounded-[12px] border border-dashed border-border-strong bg-bg/60 px-5 py-12 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-full bg-surface text-muted">
        <PhoneCall size={20} aria-hidden />
      </span>
      <p className="mt-3 text-sm font-medium text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">{body}</p>
    </section>
  );
}
