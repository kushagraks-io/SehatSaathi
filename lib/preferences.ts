export type AssistantPreferences = {
  /** BCP 47 tag for the assistant's speech; Wispr Flow receives its primary subtag. */
  speechLanguage: string;
  /** Read the assistant's reply aloud with the device voice. */
  readAloud: boolean;
};

export const SPEECH_LANGUAGES = [
  { value: "en-IN", label: "English (India)" },
  { value: "hi-IN", label: "हिन्दी — Hindi" },
  { value: "ml-IN", label: "മലയാളം — Malayalam" },
  { value: "ta-IN", label: "தமிழ் — Tamil" },
  { value: "kn-IN", label: "ಕನ್ನಡ — Kannada" },
  { value: "bn-IN", label: "বাংলা — Bengali" },
  { value: "mr-IN", label: "मराठी — Marathi" },
] as const;

export const DEFAULT_PREFERENCES: AssistantPreferences = {
  speechLanguage: "en-IN",
  readAloud: false,
};

const KEY = "sehatsaathi.preferences";

export function readPreferences(): AssistantPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AssistantPreferences>;
    const known = SPEECH_LANGUAGES.some((item) => item.value === parsed.speechLanguage);
    return {
      speechLanguage: known ? String(parsed.speechLanguage) : DEFAULT_PREFERENCES.speechLanguage,
      readAloud: Boolean(parsed.readAloud),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function writePreferences(preferences: AssistantPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(preferences));
  } catch {
    // Storage can be blocked in private windows; the defaults still work.
  }
}
