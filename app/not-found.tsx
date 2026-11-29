import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">Not found</p>
      <h1 className="display mt-3 text-5xl text-ink">We could not find that page.</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        The patient may have been removed, or the link was mistyped.
      </p>
      <div className="mt-6 flex gap-2">
        <Link href="/patients" className="btn btn-primary">All patients</Link>
        <Link href="/" className="btn btn-ghost">Home</Link>
      </div>
    </main>
  );
}
