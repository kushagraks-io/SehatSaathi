import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { currentCaregiver } from "@/lib/session";

export const dynamic = "force-dynamic";

const STATUSES = ["open", "acknowledged", "resolved"] as const;
type AlertStatus = (typeof STATUSES)[number];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const caregiver = await currentCaregiver();
  if (!caregiver) {
    return NextResponse.json({ error: "Sign in to update an alert." }, { status: 401 });
  }

  const { id } = await params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: "That alert id is not valid." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON with a status of open, acknowledged or resolved." }, { status: 400 });
  }

  const raw = (body as { status?: unknown } | null)?.status;
  const status = typeof raw === "string" ? (raw.trim().toLowerCase() as AlertStatus) : null;
  if (!status || !STATUSES.includes(status)) {
    return NextResponse.json({ error: "Status must be open, acknowledged or resolved." }, { status: 400 });
  }

  try {
    const [row] = await query<{
      id: string;
      status: AlertStatus;
      acknowledged_at: Date | null;
      resolved_at: Date | null;
    }>(
      `update alerts
       set status = $2,
           acknowledged_at = case
             when $2 = 'open' then null
             when $2 = 'acknowledged' then coalesce(acknowledged_at, now())
             else acknowledged_at end,
           resolved_at = case when $2 = 'resolved' then now() else null end
       where id = $1
         and patient_id in (select id from patients where caregiver_id = $3)
       returning id, status, acknowledged_at, resolved_at`,
      [id, status, caregiver.id],
    );

    if (!row) {
      return NextResponse.json({ error: "That alert no longer exists." }, { status: 404 });
    }

    return NextResponse.json({
      id: row.id,
      status: row.status,
      acknowledgedAt: row.acknowledged_at?.toISOString() ?? null,
      resolvedAt: row.resolved_at?.toISOString() ?? null,
    });
  } catch (error) {
    console.error("PATCH /api/alerts/[id] failed", error);
    return NextResponse.json({ error: "The alert could not be updated. Try again." }, { status: 500 });
  }
}
