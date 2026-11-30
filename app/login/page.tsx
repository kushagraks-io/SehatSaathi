import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from "lucide-react";
import { query } from "@/lib/db";
import { initials } from "@/lib/format";
import { currentCaregiver } from "@/lib/session";
import { signInAction } from "./actions";

export const dynamic = "force-dynamic";

type CaregiverRow = {
  id: string;
  name: string;
  role: string;
  phone: string | null;
  languages: string[];
};

const PROMISES = [
  "Seeded demo data — eight fictional patients, no real people",
  "No password and no account to create",
  "Nothing is sent anywhere except this app and Wispr Flow",
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await currentCaregiver()) redirect("/dashboard");

  const { error } = await searchParams;
  const caregivers = await query<CaregiverRow>(
    "select id, name, role, phone, languages from caregivers order by name",
  );

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="flex flex-col justify-between bg-forest px-6 py-8 text-white sm:px-10 lg:px-14 lg:py-12">
        <Link href="/" className="flex w-fit items-center gap-2.5 rounded-[12px] p-1">
          <span className="grid size-9 place-items-center rounded-[10px] bg-white/10">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 9v6M8 6.5v11M12 4v16M16 7v10M20 10v4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="text-[0.9375rem] font-semibold tracking-tight">SehatSaathi</span>
        </Link>

        <div className="my-10 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mint-deep">Your workspace</p>
          <h1 className="display mt-3 text-[clamp(2rem,4.5vw,3rem)] leading-tight">
            Who is starting the day?
          </h1>
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-mint">
            SehatSaathi answers to the health worker signed in: their patients, their calls, their alerts.
            Pick an account below to open the dashboard.
          </p>

          <ul className="mt-7 space-y-2.5 text-sm text-mint">
            {PROMISES.map((item) => (
              <li key={item} className="flex gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-mint-deep" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="flex items-center gap-2 text-xs text-mint">
          <ShieldCheck size={14} aria-hidden />
          Hackathon prototype · demo data only · not a medical device
        </p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-[420px]">
          <p className="eyebrow">Sign in</p>
          <h2 className="display mt-2 text-[1.75rem] leading-tight text-ink">Choose your account</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Both accounts exist in the demo database. There is no password — this is a prototype, not a
            real sign-in.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[12px] border border-critical-line bg-critical-soft px-4 py-3 text-sm text-critical"
            >
              That account could not be found. Pick one of the accounts below.
            </div>
          )}

          <ul className="mt-5 space-y-2.5">
            {caregivers.map((caregiver) => (
              <li key={caregiver.id}>
                <form action={signInAction}>
                  <input type="hidden" name="caregiverId" value={caregiver.id} />
                  <button
                    type="submit"
                    className="group flex w-full items-center gap-3 rounded-[14px] border border-border bg-surface px-4 py-3.5 text-left transition-colors hover:border-mint-deep hover:bg-mint/40 focus-visible:border-emerald focus-visible:outline-none"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-forest text-xs font-semibold text-white">
                      {initials(caregiver.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] font-medium text-ink">{caregiver.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {caregiver.role}
                        {caregiver.phone ? ` · ${caregiver.phone}` : ""}
                      </span>
                      {caregiver.languages.length > 0 && (
                        <span className="mt-0.5 block truncate text-xs text-faint">
                          Speaks {caregiver.languages.join(", ")}
                        </span>
                      )}
                    </span>
                    <ArrowRight
                      size={16}
                      className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-forest"
                      aria-hidden
                    />
                  </button>
                </form>
              </li>
            ))}
          </ul>

          {caregivers.length === 0 && (
            <p className="mt-5 rounded-[12px] border border-border bg-bg/70 px-4 py-3 text-sm text-muted">
              No caregivers in the database yet. Run the seed script, then reload this page.
            </p>
          )}

          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft size={14} aria-hidden />
            Back to the home page
          </Link>
        </div>
      </section>
    </div>
  );
}
