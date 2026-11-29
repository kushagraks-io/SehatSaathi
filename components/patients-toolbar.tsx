"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { AddPatientButton } from "@/components/add-patient";

export function PatientsToolbar({
  initialQuery,
  filter,
  total,
}: {
  initialQuery: string;
  filter: string;
  total: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (filter !== "all") params.set("filter", filter);
      const search = params.toString();
      const href = search ? `/patients?${search}` : "/patients";
      const current = `${window.location.pathname}${window.location.search}`;
      if (href === current) return;
      router.replace(href, { scroll: false });
    }, 280);
    return () => clearTimeout(timer);
  }, [query, filter, router]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-xs">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
        <label htmlFor="patient-search" className="sr-only">
          Search patients by name or village
        </label>
        <input
          id="patient-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name or village"
          className="field pl-9 pr-9"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-faint hover:bg-bg hover:text-ink"
            aria-label="Clear search"
          >
            <X size={14} aria-hidden />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <p className="tnum text-sm text-muted" aria-live="polite">
          {total} {total === 1 ? "patient" : "patients"}
        </p>
        <AddPatientButton className="btn btn-primary sm:ml-3">
          <span className="text-[0.9375rem]">Add patient</span>
        </AddPatientButton>
      </div>
    </div>
  );
}
