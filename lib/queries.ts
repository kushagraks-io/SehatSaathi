import { query } from "@/lib/db";
import type {
  ActivityRow,
  AlertRow,
  AttentionRow,
  CallFeedItem,
  CallOutcome,
  CallRecord,
  CaregiverProfile,
  DashboardSummary,
  Medication,
  MedicationEntry,
  PatientDetail,
  PatientListItem,
  PatientStatus,
  TranscriptTurn,
} from "@/lib/types";

const iso = (value: Date | string | null) =>
  value ? new Date(value).toISOString() : null;

export async function getDashboardSummary(caregiverId: string): Promise<DashboardSummary> {
  const [counts] = await query<{
    total_patients: string;
    calls_today: string;
    needs_attention: string;
    scheduled_today: string;
  }>(
    `
    select
      (select count(*) from patients where caregiver_id = $1) as total_patients,
      (select count(*) from calls c
        join patients p on p.id = c.patient_id
        where p.caregiver_id = $1 and c.outcome = 'completed'
          and c.completed_at >= current_date) as calls_today,
      (select count(*) from calls c
        join patients p on p.id = c.patient_id
        where p.caregiver_id = $1 and c.outcome = 'scheduled'
          and c.scheduled_for >= current_date
          and c.scheduled_for < current_date + interval '1 day') as scheduled_today,
      (select count(*) from patients p
        where p.caregiver_id = $1
          and (p.status <> 'stable'
            or exists (select 1 from alerts a
                       where a.patient_id = p.id and a.status <> 'resolved'))) as needs_attention
  `,
    [caregiverId],
  );

  const attentionRows = await query<{
    id: string;
    full_name: string;
    age: number;
    village: string;
    status: PatientStatus;
    issue: string;
    priority: "low" | "medium" | "high";
    last_contact: Date | null;
  }>(`
    with latest_alert as (
      select distinct on (patient_id) patient_id, reason, priority, created_at
      from alerts
      where status <> 'resolved'
      order by patient_id, created_at desc
    ),
    last_contact as (
      select patient_id, max(coalesce(completed_at, scheduled_for)) as at
      from calls
      group by patient_id
    )
    select p.id, p.full_name, p.age, p.village, p.status,
           coalesce(la.reason, 'Flagged for follow-up by ' || c.name) as issue,
           coalesce(la.priority, 'medium') as priority,
           lc.at as last_contact
    from patients p
    left join latest_alert la on la.patient_id = p.id
    left join last_contact lc on lc.patient_id = p.id
    left join caregivers c on c.id = p.caregiver_id
    where p.caregiver_id = $1
      and (la.patient_id is not null or p.status <> 'stable')
    order by case coalesce(la.priority, 'medium')
               when 'high' then 0 when 'medium' then 1 else 2 end,
             case p.status when 'critical' then 0 when 'attention' then 1 else 2 end,
             coalesce(la.created_at, p.created_at) desc
    limit 8
  `,
    [caregiverId],
  );

  const activityRows = await query<{
    id: string;
    patient_id: string;
    patient_name: string;
    language: string;
    outcome: CallOutcome;
    at: Date;
    duration_seconds: number | null;
    summary: string | null;
  }>(`
    select c.id, c.patient_id, p.full_name as patient_name, c.language, c.outcome,
           coalesce(c.completed_at, c.scheduled_for) as at,
           c.duration_seconds, c.summary
    from calls c
    join patients p on p.id = c.patient_id
    where p.caregiver_id = $1
    order by coalesce(c.completed_at, c.scheduled_for) desc
    limit 6
  `,
    [caregiverId],
  );

  const attention: AttentionRow[] = attentionRows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    age: row.age,
    village: row.village,
    status: row.status,
    issue: row.issue,
    priority: row.priority,
    lastContact: iso(row.last_contact),
  }));

  const activity: ActivityRow[] = activityRows.map((row) => ({
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patient_name,
    language: row.language,
    outcome: row.outcome,
    at: row.at.toISOString(),
    durationSeconds: row.duration_seconds,
    summary: row.summary,
  }));

  return {
    totalPatients: Number(counts?.total_patients ?? 0),
    callsToday: Number(counts?.calls_today ?? 0),
    scheduledToday: Number(counts?.scheduled_today ?? 0),
    needsAttention: Number(counts?.needs_attention ?? 0),
    attention,
    activity,
  };
}

export async function getPatients(
  caregiverId: string,
  options: { q?: string; filter?: "all" | "attention" | "stable" } = {},
): Promise<PatientListItem[]> {
  const q = options.q?.trim() ?? "";
  const filter = options.filter ?? "all";

  const rows = await query<{
    id: string;
    full_name: string;
    age: number;
    village: string;
    language: string;
    phone: string;
    status: PatientStatus;
    conditions: string[];
    caregiver_name: string | null;
    open_alerts: string;
    last_contact: Date | null;
    created_at: Date;
  }>(
    `
    select p.id, p.full_name, p.age, p.village, p.language, p.phone, p.status, p.conditions,
           c.name as caregiver_name, p.created_at,
           (select count(*) from alerts a
             where a.patient_id = p.id and a.status <> 'resolved') as open_alerts,
           (select max(coalesce(completed_at, scheduled_for)) from calls
             where patient_id = p.id) as last_contact
    from patients p
    left join caregivers c on c.id = p.caregiver_id
    where ($1 = '' or p.full_name ilike '%' || $1 || '%' or p.village ilike '%' || $1 || '%')
      and ($2 = 'all'
           or ($2 = 'attention' and (p.status <> 'stable'
                or exists (select 1 from alerts a
                           where a.patient_id = p.id and a.status <> 'resolved')))
           or ($2 = 'stable' and p.status = 'stable'))
      and p.caregiver_id = $3
    order by
      case p.status when 'critical' then 0 when 'attention' then 1 else 2 end,
      p.full_name asc
    `,
    [q, filter, caregiverId],
  );

  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    age: row.age,
    village: row.village,
    language: row.language,
    phone: row.phone,
    status: row.status,
    conditions: row.conditions,
    caregiverName: row.caregiver_name,
    openAlerts: Number(row.open_alerts),
    lastContact: iso(row.last_contact),
    createdAt: row.created_at.toISOString(),
  }));
}

export async function getPatient(caregiverId: string, id: string): Promise<PatientDetail | null> {
  const [row] = await query<{
    id: string;
    full_name: string;
    age: number;
    gender: string | null;
    village: string;
    phone: string;
    language: string;
    status: PatientStatus;
    conditions: string[];
    relationship: string;
    caregiver_name: string | null;
    caregiver_phone: string | null;
    notes: string | null;
    created_at: Date;
    open_alerts: string;
  }>(
    `
    select p.id, p.full_name, p.age, p.gender, p.village, p.phone, p.language, p.status,
           p.conditions, p.relationship, p.caregiver_phone, p.notes, p.created_at,
           c.name as caregiver_name,
           (select count(*) from alerts a
             where a.patient_id = p.id and a.status <> 'resolved') as open_alerts
    from patients p
    left join caregivers c on c.id = p.caregiver_id
    where p.id = $1 and p.caregiver_id = $2
    `,
    [id, caregiverId],
  );

  if (!row) return null;

  const [medicines, calls] = await Promise.all([
    query<{
      id: string;
      name: string;
      dosage: string;
      frequency: string;
      reminder_times: string[];
      prescribed_by: string;
      verified: boolean;
      notes: string | null;
    }>(
      `select id, name, dosage, frequency, reminder_times, prescribed_by, verified, notes
       from medications where patient_id = $1
       order by verified desc, name asc`,
      [id],
    ),
    query<{
      id: string;
      outcome: CallOutcome;
      scheduled_for: Date;
      completed_at: Date | null;
      duration_seconds: number | null;
      language: string;
      summary: string | null;
      follow_up: string | null;
      transcript: TranscriptTurn[];
    }>(
      `select id, outcome, scheduled_for, completed_at, duration_seconds, language,
              summary, follow_up, transcript
       from calls where patient_id = $1
       order by scheduled_for desc
       limit 12`,
      [id],
    ),
  ]);

  const medicinesOut: Medication[] = medicines.map((m) => ({
    id: m.id,
    name: m.name,
    dosage: m.dosage,
    frequency: m.frequency,
    reminderTimes: m.reminder_times,
    prescribedBy: m.prescribed_by,
    verified: m.verified,
    notes: m.notes,
  }));

  const callsOut: CallRecord[] = calls.map((c) => ({
    id: c.id,
    outcome: c.outcome,
    scheduledFor: c.scheduled_for.toISOString(),
    completedAt: iso(c.completed_at),
    durationSeconds: c.duration_seconds,
    language: c.language,
    summary: c.summary,
    followUp: c.follow_up,
    transcript: c.transcript ?? [],
  }));

  return {
    id: row.id,
    fullName: row.full_name,
    age: row.age,
    gender: row.gender,
    village: row.village,
    phone: row.phone,
    language: row.language,
    status: row.status,
    conditions: row.conditions,
    caregiverName: row.caregiver_name,
    openAlerts: Number(row.open_alerts),
    lastContact: callsOut[0]?.completedAt ?? callsOut[0]?.scheduledFor ?? null,
    createdAt: row.created_at.toISOString(),
    relationship: row.relationship,
    caregiverPhone: row.caregiver_phone,
    notes: row.notes,
    medicines: medicinesOut,
    calls: callsOut,
  };
}

export async function getMedicationSchedule(caregiverId: string): Promise<MedicationEntry[]> {
  const rows = await query<{
    id: string;
    patient_id: string;
    patient_name: string;
    village: string;
    name: string;
    dosage: string;
    frequency: string;
    reminder_times: string[];
    prescribed_by: string;
    verified: boolean;
    notes: string | null;
  }>(`
    select m.id, m.patient_id, p.full_name as patient_name, p.village, m.name, m.dosage,
           m.frequency, m.reminder_times, m.prescribed_by, m.verified, m.notes
    from medications m
    join patients p on p.id = m.patient_id
    where p.caregiver_id = $1
    order by p.full_name asc, m.name asc
  `,
    [caregiverId],
  );

  return rows.map((row) => ({
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patient_name,
    village: row.village,
    name: row.name,
    dosage: row.dosage,
    frequency: row.frequency,
    reminderTimes: row.reminder_times,
    prescribedBy: row.prescribed_by,
    verified: row.verified,
    notes: row.notes,
  }));
}

export async function getCallFeed(caregiverId: string, limit = 60): Promise<CallFeedItem[]> {
  const rows = await query<{
    id: string;
    patient_id: string;
    patient_name: string;
    village: string;
    outcome: CallOutcome;
    scheduled_for: Date;
    completed_at: Date | null;
    duration_seconds: number | null;
    language: string;
    summary: string | null;
    follow_up: string | null;
    transcript: TranscriptTurn[];
  }>(
    `select c.id, c.patient_id, p.full_name as patient_name, p.village, c.outcome,
            c.scheduled_for, c.completed_at, c.duration_seconds, c.language,
            c.summary, c.follow_up, c.transcript
     from calls c
     join patients p on p.id = c.patient_id
     where p.caregiver_id = $1
     order by coalesce(c.completed_at, c.scheduled_for) desc
     limit $2`,
    [caregiverId, limit],
  );

  return rows.map((row) => ({
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patient_name,
    village: row.village,
    outcome: row.outcome,
    scheduledFor: row.scheduled_for.toISOString(),
    completedAt: iso(row.completed_at),
    durationSeconds: row.duration_seconds,
    language: row.language,
    summary: row.summary,
    followUp: row.follow_up,
    transcript: row.transcript ?? [],
  }));
}

export async function getAlerts(caregiverId: string): Promise<AlertRow[]> {
  const rows = await query<{
    id: string;
    patient_id: string;
    patient_name: string;
    village: string;
    reason: string;
    detail: string | null;
    priority: AlertRow["priority"];
    status: AlertRow["status"];
    assignee_name: string | null;
    created_at: Date;
    acknowledged_at: Date | null;
    resolved_at: Date | null;
  }>(`
    select a.id, a.patient_id, p.full_name as patient_name, p.village, a.reason, a.detail,
           a.priority, a.status, c.name as assignee_name, a.created_at,
           a.acknowledged_at, a.resolved_at
    from alerts a
    join patients p on p.id = a.patient_id
    left join caregivers c on c.id = a.assigned_to
    where p.caregiver_id = $1
    order by
      case a.status when 'open' then 0 when 'acknowledged' then 1 else 2 end,
      case a.priority when 'high' then 0 when 'medium' then 1 else 2 end,
      a.created_at desc
  `,
    [caregiverId],
  );

  return rows.map((row) => ({
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patient_name,
    village: row.village,
    reason: row.reason,
    detail: row.detail,
    priority: row.priority,
    status: row.status,
    assigneeName: row.assignee_name,
    createdAt: row.created_at.toISOString(),
    acknowledgedAt: iso(row.acknowledged_at),
    resolvedAt: iso(row.resolved_at),
  }));
}

export async function getCaregiverProfile(id: string): Promise<CaregiverProfile | null> {
  const [row] = await query<{
    id: string;
    name: string;
    role: string;
    phone: string | null;
    email: string | null;
    languages: string[];
    patient_count: string;
  }>(
    `select c.id, c.name, c.role, c.phone, c.email, c.languages,
            (select count(*) from patients p where p.caregiver_id = c.id) as patient_count
     from caregivers c where c.id = $1`,
    [id],
  );

  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    role: row.role,
    phone: row.phone,
    email: row.email,
    languages: row.languages,
    patientCount: Number(row.patient_count),
  };
}

export async function getDemoCounts(caregiverId: string): Promise<{
  patients: number;
  calls: number;
  alerts: number;
  openAlerts: number;
  medicines: number;
}> {
  const [row] = await query<{
    patients: string;
    calls: string;
    alerts: string;
    open_alerts: string;
    medicines: string;
  }>(
    `
    select
      (select count(*) from patients where caregiver_id = $1) as patients,
      (select count(*) from calls c join patients p on p.id = c.patient_id
        where p.caregiver_id = $1) as calls,
      (select count(*) from alerts a join patients p on p.id = a.patient_id
        where p.caregiver_id = $1) as alerts,
      (select count(*) from alerts a join patients p on p.id = a.patient_id
        where p.caregiver_id = $1 and a.status <> 'resolved') as open_alerts,
      (select count(*) from medications m join patients p on p.id = m.patient_id
        where p.caregiver_id = $1) as medicines
  `,
    [caregiverId],
  );

  return {
    patients: Number(row?.patients ?? 0),
    calls: Number(row?.calls ?? 0),
    alerts: Number(row?.alerts ?? 0),
    openAlerts: Number(row?.open_alerts ?? 0),
    medicines: Number(row?.medicines ?? 0),
  };
}

export async function countPatientsNeedingAttention(caregiverId: string): Promise<number> {
  const [row] = await query<{ count: string }>(
    `
    select count(*) as count from patients p
    where p.caregiver_id = $1
      and (p.status <> 'stable'
        or exists (select 1 from alerts a where a.patient_id = p.id and a.status <> 'resolved'))
  `,
    [caregiverId],
  );
  return Number(row?.count ?? 0);
}
