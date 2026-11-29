"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-critical-soft text-critical">
        <TriangleAlert size={22} aria-hidden />
      </span>
      <h2 className="mt-4 text-xl font-semibold tracking-tight text-ink">This screen could not load</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        The care records did not come back from the database. Nothing was changed. Try again — if it keeps
        happening, the database may be down.
      </p>
      <button type="button" onClick={reset} className="btn btn-primary mt-5">
        <RotateCcw size={16} aria-hidden />
        Try again
      </button>
    </div>
  );
}
