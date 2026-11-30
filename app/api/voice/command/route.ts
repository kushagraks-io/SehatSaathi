import { NextResponse } from "next/server";
import { getPatients } from "@/lib/queries";
import { describeIntent, parseCommand, type NavigateTarget } from "@/lib/command-engine";
import { query } from "@/lib/db";
import { currentCaregiver } from "@/lib/session";

export const dynamic = "force-dynamic";

type Action =
  | { type: "navigate"; href: string; label: string }
  | { type: "add_patient"; label: string };

const NAVIGATION: Record<NavigateTarget, { href: string; label: string }> = {
  dashboard: { href: "/dashboard", label: "overview" },
  patients: { href: "/patients", label: "patient list" },
  medication: { href: "/medication", label: "medication schedule" },
  calls: { href: "/calls", label: "voice calls" },
  alerts: { href: "/alerts", label: "alerts" },
  settings: { href: "/settings", label: "settings" },
};

export async function POST(request: Request) {
  const caregiver = await currentCaregiver();
  if (!caregiver) {
    return NextResponse.json({ error: "Sign in to ask about your patients." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON with a text field." }, { status: 400 });
  }

  const raw = (body as { text?: unknown } | null)?.text;
  const text = typeof raw === "string" ? raw.trim().slice(0, 300) : "";
  if (!text) {
    return NextResponse.json({ error: "Say or type a command." }, { status: 400 });
  }

  const intent = parseCommand(text);

  try {
    if (intent.kind === "attention") {
      const [row] = await query<{ count: string; top_name: string | null }>(
        `
        select count(distinct p.id) as count, min(p.full_name) as top_name
        from patients p
        where p.caregiver_id = $1
          and (p.status <> 'stable'
            or exists (select 1 from alerts a
                       where a.patient_id = p.id and a.status <> 'resolved'))
      `,
        [caregiver.id],
      );
      const count = Number(row?.count ?? 0);
      return NextResponse.json({
        transcript: text,
        understood: describeIntent(intent),
        message:
          count === 0
            ? "Nobody is waiting on you right now. All patients are stable."
            : `${count} ${count === 1 ? "patient needs" : "patients need"} attention today. Showing the list.`,
        action: { type: "navigate", href: "/patients?filter=attention", label: "Open the list" } satisfies Action,
      });
    }

    if (intent.kind === "calls_today") {
      const [row] = await query<{ count: string }>(
        `
        select count(*) as count from calls c
        join patients p on p.id = c.patient_id
        where p.caregiver_id = $1 and c.outcome = 'completed'
          and c.completed_at >= current_date
      `,
        [caregiver.id],
      );
      const count = Number(row?.count ?? 0);
      return NextResponse.json({
        transcript: text,
        understood: describeIntent(intent),
        message: `${count} ${count === 1 ? "call has" : "calls have"} been completed today. Scheduled calls that nobody picked up are not counted.`,
        action: { type: "navigate", href: "/dashboard", label: "See voice activity" } satisfies Action,
      });
    }

    if (intent.kind === "patient_count") {
      const [row] = await query<{ count: string }>(
        "select count(*) as count from patients where caregiver_id = $1",
        [caregiver.id],
      );
      const count = Number(row?.count ?? 0);
      return NextResponse.json({
        transcript: text,
        understood: describeIntent(intent),
        message: `You are looking after ${count} patients.`,
        action: { type: "navigate", href: "/patients", label: "Open patients" } satisfies Action,
      });
    }

    if (intent.kind === "find") {
      const matches = await getPatients(caregiver.id, { q: intent.name });
      if (matches.length === 1) {
        const patient = matches[0];
        return NextResponse.json({
          transcript: text,
          understood: describeIntent(intent),
          message: `${patient.fullName}, ${patient.age}, ${patient.village}. ${patient.conditions.join(", ") || "No recorded conditions"}. ${patient.openAlerts > 0 ? `${patient.openAlerts} open alert.` : "No open alerts."}`,
          action: {
            type: "navigate",
            href: `/patients/${patient.id}`,
            label: `Open ${patient.fullName.split(" ")[0]}'s profile`,
          } satisfies Action,
        });
      }
      return NextResponse.json({
        transcript: text,
        understood: describeIntent(intent),
        message:
          matches.length === 0
            ? `I could not find anyone matching "${intent.name}". Check the spelling, or add them as a patient.`
            : `${matches.length} patients match "${intent.name}". Opening the filtered list.`,
        action: {
          type: "navigate",
          href: `/patients?q=${encodeURIComponent(intent.name)}`,
          label: "Open patients",
        } satisfies Action,
      });
    }

    if (intent.kind === "add_patient") {
      return NextResponse.json({
        transcript: text,
        understood: describeIntent(intent),
        message: "Opening the new patient form. A clinician still has to confirm any medication.",
        action: { type: "add_patient", label: "Add a patient" } satisfies Action,
      });
    }

    if (intent.kind === "navigate") {
      const target = NAVIGATION[intent.target];
      return NextResponse.json({
        transcript: text,
        understood: describeIntent(intent),
        message: `Opening your ${target.label}.`,
        action: { type: "navigate", href: target.href, label: `Open ${target.label}` } satisfies Action,
      });
    }

    return NextResponse.json({
      transcript: text,
      understood: "Not understood",
      message:
        'I did not catch a command there. Try "Show patients who need attention", "How many calls today?" or "Find Ramesh Kumar".',
      action: { type: "navigate", href: "/dashboard", label: "Open dashboard" } satisfies Action,
    });
  } catch (error) {
    console.error("voice command failed", error);
    return NextResponse.json(
      { error: "The assistant could not reach the database. Try again in a moment." },
      { status: 500 },
    );
  }
}
