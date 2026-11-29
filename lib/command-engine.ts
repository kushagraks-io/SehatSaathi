export type NavigateTarget =
  | "dashboard"
  | "patients"
  | "medication"
  | "calls"
  | "alerts"
  | "settings";

export type VoiceIntent =
  | { kind: "attention" }
  | { kind: "calls_today" }
  | { kind: "patient_count" }
  | { kind: "find"; name: string }
  | { kind: "add_patient" }
  | { kind: "navigate"; target: NavigateTarget }
  | { kind: "unclear" };

const NAV_RULES: Array<{ test: RegExp; target: NavigateTarget }> = [
  { test: /\b(medications?|medicines?|doses?|pills?|tablets?)\b/i, target: "medication" },
  { test: /\b(alerts?|notifications?)\b/i, target: "alerts" },
  { test: /\b(settings?|preferences)\b/i, target: "settings" },
  { test: /\b(dashboard|home|overview)\b/i, target: "dashboard" },
  { test: /\b(patients|people|list)\b/i, target: "patients" },
];

const FIND_PATTERN =
  /\b(?:find|search|show me|open|look up|where is|call)\s+(?:the patient\s+)?([A-Za-z][A-Za-z.\s]{1,40})$/i;

const STOPWORDS = new Set([
  "all",
  "the",
  "patients",
  "patient",
  "people",
  "dashboard",
  "today",
  "please",
  "now",
  "list",
]);

export function parseCommand(raw: string): VoiceIntent {
  const text = raw.trim().replace(/\s+/g, " ").replace(/[?!.]+$/, "");
  if (!text) return { kind: "unclear" };

  if (/\bfind\b|\bsearch\b|\blook up\b|\bopen profile\b|\bwhere is\b/i.test(text)) {
    const match = text.match(FIND_PATTERN);
    const name = match?.[1]?.trim();
    if (name && !STOPWORDS.has(name.toLowerCase())) return { kind: "find", name };
  }

  if (/\b(add|register|new)\b.*\bpatient\b/i.test(text)) return { kind: "add_patient" };

  if (/\b(attention|urgent|worry|worrying|risk|critical|follow[- ]?up|reminder)\b/i.test(text)) {
    return { kind: "attention" };
  }

  if (/\b(call history|call log|voice calls|recent calls|all calls)\b/i.test(text)) {
    return { kind: "navigate", target: "calls" };
  }
  if (/\b(call|calls|spoken|spoke|rang)\b/i.test(text)) return { kind: "calls_today" };
  if (/\bhow many patients\b|\bpatient count\b|\btotal patients\b/i.test(text)) {
    return { kind: "patient_count" };
  }

  for (const rule of NAV_RULES) {
    if (rule.test.test(text)) return { kind: "navigate", target: rule.target };
  }

  // A bare name is treated as a lookup, which is what people say naturally.
  if (/^[A-Za-z][A-Za-z.\s]{2,40}$/.test(text) && !STOPWORDS.has(text.toLowerCase())) {
    return { kind: "find", name: text };
  }

  return { kind: "unclear" };
}

const TARGET_LABEL: Record<NavigateTarget, string> = {
  dashboard: "dashboard",
  patients: "patients",
  medication: "medication schedule",
  calls: "voice calls",
  alerts: "alerts",
  settings: "settings",
};

export function describeIntent(intent: VoiceIntent): string {
  switch (intent.kind) {
    case "attention":
      return "Patients who need attention";
    case "calls_today":
      return "Calls completed today";
    case "patient_count":
      return "Patient count";
    case "find":
      return `Find ${intent.name}`;
    case "add_patient":
      return "Add a patient";
    case "navigate":
      return `Open ${TARGET_LABEL[intent.target]}`;
    default:
      return "Not understood";
  }
}

export const SAMPLE_COMMANDS = [
  "Show patients who need attention",
  "How many calls today?",
  "Show medication schedule",
  "Find Ramesh Kumar",
];
