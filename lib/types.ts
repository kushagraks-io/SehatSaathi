export type PatientStatus = "stable" | "attention" | "critical";
export type CallOutcome = "scheduled" | "completed" | "unanswered" | "failed";
export type AlertPriority = "low" | "medium" | "high";
export type AlertStatus = "open" | "acknowledged" | "resolved";

export type TranscriptTurn = {
  speaker: "assistant" | "patient";
  text: string;
};

export type PatientListItem = {
  id: string;
  fullName: string;
  age: number;
  village: string;
  language: string;
  phone: string;
  status: PatientStatus;
  conditions: string[];
  caregiverName: string | null;
  openAlerts: number;
  lastContact: string | null;
  createdAt: string;
};

export type AttentionRow = {
  id: string;
  fullName: string;
  age: number;
  village: string;
  status: PatientStatus;
  issue: string;
  priority: AlertPriority;
  lastContact: string | null;
};

export type ActivityRow = {
  id: string;
  patientId: string;
  patientName: string;
  language: string;
  outcome: CallOutcome;
  at: string;
  durationSeconds: number | null;
  summary: string | null;
};

export type DashboardSummary = {
  totalPatients: number;
  callsToday: number;
  scheduledToday: number;
  needsAttention: number;
  attention: AttentionRow[];
  activity: ActivityRow[];
};

export type Medication = {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  reminderTimes: string[];
  prescribedBy: string;
  verified: boolean;
  notes: string | null;
};

export type CallRecord = {
  id: string;
  outcome: CallOutcome;
  scheduledFor: string;
  completedAt: string | null;
  durationSeconds: number | null;
  language: string;
  summary: string | null;
  followUp: string | null;
  transcript: TranscriptTurn[];
};

export type PatientDetail = PatientListItem & {
  gender: string | null;
  relationship: string;
  caregiverPhone: string | null;
  notes: string | null;
  medicines: Medication[];
  calls: CallRecord[];
};

export type MedicationEntry = Medication & {
  patientId: string;
  patientName: string;
  village: string;
};

export type CallFeedItem = CallRecord & {
  patientId: string;
  patientName: string;
  village: string;
};

export type AlertRow = {
  id: string;
  patientId: string;
  patientName: string;
  village: string;
  reason: string;
  detail: string | null;
  priority: AlertPriority;
  status: AlertStatus;
  assigneeName: string | null;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
};

export type CaregiverProfile = {
  id: string;
  name: string;
  role: string;
  phone: string | null;
  email: string | null;
  languages: string[];
  patientCount: number;
};
