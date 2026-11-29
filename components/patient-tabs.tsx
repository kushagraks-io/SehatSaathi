"use client";

import { useId, useState, type ReactNode } from "react";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "medication", label: "Medication" },
  { key: "calls", label: "Voice history" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function PatientTabs({
  overview,
  medication,
  calls,
  counts,
}: {
  overview: ReactNode;
  medication: ReactNode;
  calls: ReactNode;
  counts: { medication: number; calls: number };
}) {
  const [active, setActive] = useState<TabKey>("overview");
  const id = useId();

  const panel = active === "overview" ? overview : active === "medication" ? medication : calls;

  return (
    <div>
      <div
        role="tablist"
        aria-label="Patient details"
        className="flex gap-1 overflow-x-auto border-b border-border pb-px"
      >
        {TABS.map((tab) => {
          const selected = active === tab.key;
          const count = tab.key === "medication" ? counts.medication : tab.key === "calls" ? counts.calls : null;
          return (
            <button
              key={tab.key}
              id={`${id}-tab-${tab.key}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              aria-label={tab.label}
              onClick={() => setActive(tab.key)}
              className={`relative -mb-px flex min-h-[44px] items-center gap-1.5 whitespace-nowrap px-3 text-sm font-medium transition-colors ${
                selected
                  ? "border-b-2 border-forest text-forest"
                  : "border-b-2 border-transparent text-muted hover:text-ink"
              }`}
            >
              {tab.label}
              {count !== null && count > 0 && (
                <span className="tnum rounded-full bg-bg px-1.5 text-xs text-muted">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${active}`}
        className="animate-rise pt-5"
      >
        {panel}
      </div>
    </div>
  );
}
