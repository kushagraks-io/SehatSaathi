export const DEMO_CAREGIVER_ID = "11111111-1111-4111-8111-111111111111";

export const LANGUAGES = ["Malayalam", "Hindi", "Tamil", "Kannada", "Bengali", "Marathi", "English"];

export type PatientInput = {
  fullName: string;
  age: number;
  gender: string;
  village: string;
  phone: string;
  language: string;
  relationship: string;
  caregiverPhone: string;
  conditions: string[];
  notes: string;
};

type ValidationResult =
  | { ok: true; value: PatientInput }
  | { ok: false; error: string; field?: string };

const phonePattern = /^\+?[0-9][0-9\s-]{6,17}$/;

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function validatePatient(body: unknown): ValidationResult {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Send the patient as a JSON object." };
  }
  const raw = body as Record<string, unknown>;

  const fullName = str(raw.fullName);
  if (fullName.length < 2 || fullName.length > 80) {
    return { ok: false, error: "Enter the patient's full name (2–80 characters).", field: "fullName" };
  }

  const age = Number(raw.age);
  if (!Number.isInteger(age) || age < 0 || age > 120) {
    return { ok: false, error: "Age must be a whole number between 0 and 120.", field: "age" };
  }

  const village = str(raw.village);
  if (village.length < 2 || village.length > 80) {
    return { ok: false, error: "Enter the village or town (2–80 characters).", field: "village" };
  }

  const phone = str(raw.phone);
  if (!phonePattern.test(phone)) {
    return { ok: false, error: "Enter a phone number the assistant can dial, including the code.", field: "phone" };
  }

  const caregiverPhone = str(raw.caregiverPhone);
  if (caregiverPhone && !phonePattern.test(caregiverPhone)) {
    return { ok: false, error: "The family contact number does not look right.", field: "caregiverPhone" };
  }

  const gender = str(raw.gender);
  if (gender && !["female", "male", "other"].includes(gender)) {
    return { ok: false, error: "Choose a gender from the list.", field: "gender" };
  }

  const language = str(raw.language) || "Hindi";
  if (!LANGUAGES.includes(language)) {
    return { ok: false, error: "Choose one of the supported languages.", field: "language" };
  }

  const conditions = Array.isArray(raw.conditions)
    ? raw.conditions.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
    : str(raw.conditions)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

  return {
    ok: true,
    value: {
      fullName,
      age,
      gender,
      village,
      phone,
      language,
      relationship: str(raw.relationship) || "Family",
      caregiverPhone,
      conditions: conditions.slice(0, 8),
      notes: str(raw.notes).slice(0, 500),
    },
  };
}
