import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Real calls need a telephony account (Exotel or Twilio) and an approved caller ID.
 * Neither is configured in this workspace, so nothing is dialled and nothing is invented.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON with the patient you want to call." }, { status: 400 });
  }

  const patientId = (body as { patientId?: unknown } | null)?.patientId;
  if (typeof patientId !== "string" || !UUID.test(patientId)) {
    return NextResponse.json({ error: "Choose a patient to call." }, { status: 400 });
  }

  const configured = Boolean(
    process.env.EXOTEL_API_KEY || process.env.TWILIO_ACCOUNT_SID || process.env.TELEPHONY_API_KEY,
  );

  return NextResponse.json(
    {
      error: configured
        ? "A telephony account is configured, but outbound calling is not wired up in this build. No call was placed and the history is unchanged."
        : "No telephony account is connected, so no call was placed. Add Exotel or Twilio keys (EXOTEL_API_KEY or TWILIO_ACCOUNT_SID) before calling real numbers. Every call in this list is seeded demo data.",
    },
    { status: 503 },
  );
}
