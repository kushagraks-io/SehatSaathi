import { NextResponse } from "next/server";
import { getDashboardSummary } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const summary = await getDashboardSummary();
    return NextResponse.json(summary);
  } catch (error) {
    console.error("GET /api/summary failed", error);
    return NextResponse.json({ error: "Could not load the dashboard." }, { status: 500 });
  }
}
