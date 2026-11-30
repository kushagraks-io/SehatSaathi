import { NextResponse } from "next/server";
import { getDashboardSummary } from "@/lib/queries";
import { currentCaregiver } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const caregiver = await currentCaregiver();
  if (!caregiver) {
    return NextResponse.json({ error: "Sign in to read the dashboard." }, { status: 401 });
  }

  try {
    const summary = await getDashboardSummary(caregiver.id);
    return NextResponse.json(summary);
  } catch (error) {
    console.error("GET /api/summary failed", error);
    return NextResponse.json({ error: "Could not load the dashboard." }, { status: 500 });
  }
}
