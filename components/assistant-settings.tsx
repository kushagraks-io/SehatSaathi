"use client";

import { useEffect, useState } from "react";
import { Check, RotateCcw, Volume2, VolumeX } from "lucide-react";
import {
  DEFAULT_PREFERENCES,
  SPEECH_LANGUAGES,
  readPreferences,
  writePreferences,
  type AssistantPreferences,
} from "@/lib/preferences";

export function AssistantSettings() {
  const [preferences, setPreferences] = useState<AssistantPreferences>(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [supportsSpeech, setSupportsSpeech] = useState<boolean | null>(null);

  useEffect(() => {
    setPreferences(readPreferences());
    setLoaded(true);
    setSupportsSpeech(
      typeof window !== "undefined" &&
        ("SpeechRecognition" in window || "webkitSpeechRecognition" in window),
    );
  }, []);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [saved]);

  const save = () => {
    writePreferences(preferences);
    setSaved(true);
  };

  const reset = () => {
    setPreferences(DEFAULT_PREFERENCES);
    writePreferences(DEFAULT_PREFERENCES);
    setSaved(true);
  };

  const sample = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text =
      preferences.speechLanguage === "en-IN"
        ? "Ramesh Kumar has two reminders today: Metformin after breakfast, and Amlodipine in the evening."
        : "Yeh aaj ke do reminder hain. Dawai ka time ho gaya hai.";
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = preferences.speechLanguage;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="speech-language" className="text-sm font-medium text-ink">
          Assistant language
        </label>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          Sets the language the browser listens in and the voice it replies with. Recognition still depends on the
          device; typing always works.
        </p>
        <select
          id="speech-language"
          value={preferences.speechLanguage}
          onChange={(event) => setPreferences((current) => ({ ...current, speechLanguage: event.target.value }))}
          disabled={!loaded}
          className="mt-2 h-11 w-full rounded-[12px] border border-border bg-surface px-3 text-sm text-ink focus:border-emerald focus:outline-none sm:max-w-xs"
        >
          {SPEECH_LANGUAGES.map((language) => (
            <option key={language.value} value={language.value}>
              {language.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-start justify-between gap-4 rounded-[12px] border border-border bg-bg/50 px-3.5 py-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">Read replies aloud</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            Speaks the assistant&apos;s answer through this device. Nothing is sent to a server for the voice.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={preferences.readAloud}
          aria-label="Read replies aloud"
          onClick={() => setPreferences((current) => ({ ...current, readAloud: !current.readAloud }))}
          disabled={!loaded}
          className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
            preferences.readAloud ? "bg-forest" : "bg-border-strong"
          }`}
        >
          <span
            className={`absolute top-0.5 grid size-5 place-items-center rounded-full bg-white text-forest transition-all ${
              preferences.readAloud ? "left-[22px]" : "left-0.5"
            }`}
          >
            {preferences.readAloud ? <Volume2 size={12} aria-hidden /> : <VolumeX size={12} className="text-faint" aria-hidden />}
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary h-10 min-h-10" onClick={save} disabled={!loaded}>
          <Check size={15} aria-hidden />
          Save on this device
        </button>
        <button type="button" className="btn btn-ghost h-10 min-h-10" onClick={sample} disabled={!loaded}>
          <Volume2 size={15} aria-hidden />
          Hear a sample
        </button>
        <button type="button" className="btn btn-ghost h-10 min-h-10" onClick={reset} disabled={!loaded}>
          <RotateCcw size={15} aria-hidden />
          Reset
        </button>
      </div>

      <p aria-live="polite" className="min-h-5 text-xs text-forest">
        {saved ? "Saved. The assistant uses this from your next question." : ""}
      </p>

      {supportsSpeech === false && (
        <p className="rounded-[12px] border border-amber-line bg-amber-soft px-3.5 py-2.5 text-xs leading-relaxed text-amber">
          This browser has no speech recognition. Typing a command works everywhere; the assistant will reply as
          text.
        </p>
      )}
    </div>
  );
}
