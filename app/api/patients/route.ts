import { NextResponse } from "next/server";
import { getPatients } from "@/lib/queries";
import { query } from "@/lib/db";
import { LANGUAGES, validatePatient } from "@/lib/patients";
import { currentCaregiver } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const caregiver = await currentCaregiver();
  if (!caregiver) {
    return NextResponse.json({ error: "Sign in to read the patient list." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const filterParam = searchParams.get("filter");
  const filter =
    filterParam === "attention" || filterParam === "stable" || filterParam === "all"
      ? filterParam
      : "all";

  try {
    const patients = await getPatients(caregiver.id, { q, filter });
    return NextResponse.json({ patients, count: patients.length });
  } catch (error) {
    console.error("GET /api/patients failed", error);
    return NextResponse.json({ error: "Could not load patients." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const caregiver = await currentCaregiver();
  if (!caregiver) {
    return NextResponse.json({ error: "Sign in before adding a patient." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400 });
  }

  const parsed = validatePatient(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error, field: parsed.field }, { status: 422 });
  }

  const input = parsed.value;
  try {
    const [row] = await query<{ id: string; full_name: string; status: string }>(
      `insert into patients
         (full_name, age, gender, village, phone, language, caregiver_id, relationship,
          caregiver_phone, conditions, status, notes)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'stable', $11)
       returning id, full_name, status`,
      [
        input.fullName,
        input.age,
        input.gender || null,
        input.village,
        input.phone,
        LANGUAGES.includes(input.language) ? input.language : "Hindi",
        caregiver.id,
        input.relationship || "Family",
        input.caregiverPhone || null,
        input.conditions,
        input.notes || null,
      ],
    );

    return NextResponse.json({ patient: row }, { status: 201 });
  } catch (error) {
    console.error("POST /api/patients failed", error);
    return NextResponse.json(
      { error: "The patient could not be saved. Try again in a moment." },
      { status: 500 },
    );
  }
}
