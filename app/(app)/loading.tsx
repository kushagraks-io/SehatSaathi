export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="skeleton h-3 w-32 rounded" />
        <div className="skeleton h-9 w-64 rounded" />
        <div className="skeleton h-4 w-80 max-w-full rounded" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <div key={key} className="card h-[150px] p-5">
            <div className="skeleton size-9 rounded-[10px]" />
            <div className="skeleton mt-6 h-7 w-12 rounded" />
            <div className="skeleton mt-2 h-3 w-28 rounded" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="card h-[340px] p-5"><div className="skeleton h-4 w-40 rounded" /></div>
        <div className="card h-[340px] p-5"><div className="skeleton h-4 w-40 rounded" /></div>
      </div>
    </div>
  );
}
