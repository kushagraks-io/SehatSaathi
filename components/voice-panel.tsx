"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CornerDownLeft, Sparkles } from "lucide-react";
import { VoiceRing, type RingState } from "@/components/voice-ring";
import { SAMPLE_COMMANDS } from "@/lib/command-engine";
import { readPreferences } from "@/lib/preferences";

type Action =
  | { type: "navigate"; href: string; label: string }
  | { type: "add_patient"; label: string };

type Reply = { transcript: string; understood: string; message: string; action?: Action };

type SpeechResultList = {
  length: number;
  [index: number]: { isFinal: boolean; 0: { transcript: string } };
};
type SpeechEvent = { resultIndex: number; results: SpeechResultList };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

const MIC_ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. Allow it in the address bar, or type the command instead.",
  "service-not-allowed": "This browser will not share the microphone. Type the command instead.",
  "no-speech": "I did not hear anything. Try again, or type the command.",
  network: "Speech recognition needs a connection to the browser's speech service. Type instead.",
  "audio-capture": "No microphone was found on this device. Type the command instead.",
};

export function VoicePanel({
  variant = "sheet",
  onAction,
  onStateChange,
}: {
  variant?: "hero" | "sheet";
  onAction?: (action: Action) => void;
  onStateChange?: (state: RingState) => void;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<RingState>("idle");
  const [live, setLive] = useState("");
  const [typed, setTyped] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [support, setSupport] = useState<"checking" | "yes" | "no">("checking");
  const recognitionRef = useRef<Recognition | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const ctor = (window as unknown as {
      SpeechRecognition?: RecognitionCtor;
      webkitSpeechRecognition?: RecognitionCtor;
    }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: RecognitionCtor }).webkitSpeechRecognition;
    setSupport(ctor ? "yes" : "no");
  }, []);

  useEffect(() => {
    onStateChange?.(phase);
  }, [phase, onStateChange]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const runAction = useCallback(
    (action: Action) => {
      if (onAction) {
        onAction(action);
        return;
      }
      if (action.type === "navigate") router.push(action.href);
      else router.push("/patients?new=1");
    },
    [onAction, router],
  );

  const submit = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setPhase("processing");
    setNotice(null);
    setReply(null);
    setTyped("");
    try {
      const response = await fetch("/api/voice/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      const data = await response.json();
      if (!response.ok) {
        setNotice(typeof data?.error === "string" ? data.error : "The assistant could not answer.");
        setPhase("error");
        return;
      }
      setReply(data as Reply);
      setPhase("speaking");
      const preferences = readPreferences();
      if (preferences.readAloud && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const message = typeof data?.message === "string" ? data.message : "";
        if (message) {
          const utterance = new SpeechSynthesisUtterance(message);
          utterance.lang = preferences.speechLanguage;
          window.speechSynthesis.speak(utterance);
        }
      }
    } catch {
      setNotice("The line to the server dropped. Check your connection and try again.");
      setPhase("error");
    }
  }, []);

  const startListening = useCallback(() => {
    if (support === "no") {
      setNotice("This browser cannot listen. Chrome and Edge can — for now, type the command below.");
      inputRef.current?.focus();
      return;
    }

    const ctor = (window as unknown as { SpeechRecognition?: RecognitionCtor }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: RecognitionCtor }).webkitSpeechRecognition;
    if (!ctor) return;

    recognitionRef.current?.abort();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    const recognition = new ctor();
    recognition.lang = readPreferences().speechLanguage;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let transcript = "";
      let final = false;
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
        if (event.results[i].isFinal) final = true;
      }
      setLive(transcript);
      if (final) {
        recognition.stop();
        void submit(transcript);
      }
    };
    recognition.onerror = (event) => {
      setPhase("error");
      setNotice(MIC_ERRORS[event.error] ?? `The microphone reported "${event.error}". Type the command instead.`);
    };
    recognition.onend = () => {
      setLive("");
      setPhase((current) => (current === "listening" ? "idle" : current));
    };

    recognitionRef.current = recognition;
    setReply(null);
    setNotice(null);
    setLive("");
    try {
      recognition.start();
      setPhase("listening");
    } catch {
      setPhase("error");
      setNotice("The microphone is already in use. Close other tabs and try again.");
    }
  }, [submit, support]);

  const ring = (
    <button
      type="button"
      onClick={phase === "listening" ? () => recognitionRef.current?.stop() : startListening}
      className="group relative rounded-full transition-transform duration-200 ease-out hover:scale-[1.02] active:scale-[0.99]"
      aria-label={phase === "listening" ? "Stop listening" : "Start voice command"}
    >
      <VoiceRing state={phase} size={variant === "hero" ? 300 : 208} />
      <span className="absolute inset-x-0 -bottom-1 text-center text-xs font-medium uppercase tracking-[0.16em] text-muted">
        {phase === "listening" ? "Tap to stop" : phase === "processing" ? "Thinking" : "Tap to speak"}
      </span>
    </button>
  );

  const transcriptLine =
    phase === "listening"
      ? live || "Listening…"
      : reply?.transcript ??
        (phase === "processing" ? "Reading your request…" : "Say something like “show patients who need attention”.");

  return (
    <div className={variant === "hero" ? "flex flex-col items-center gap-7" : "flex flex-col gap-5"}>
      <div className={variant === "hero" ? "pt-2" : ""}>{ring}</div>

      <div className="w-full">
        <div
          className="min-h-[3.25rem] rounded-[12px] border border-border bg-bg/70 px-4 py-3 text-[0.9375rem] leading-snug text-ink"
          aria-live="polite"
        >
          <span className={phase === "listening" || phase === "processing" ? "text-muted" : "text-muted"}>
            {transcriptLine}
          </span>
        </div>

        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(typed);
          }}
        >
          <label className="sr-only" htmlFor="voice-text">
            Type a question instead
          </label>
          <input
            id="voice-text"
            ref={inputRef}
            aria-label="Type a question instead"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={support === "no" ? "Type it here instead" : "Or type the command"}
            className="field flex-1"
            autoComplete="off"
          />
          <button type="submit" className="btn btn-primary px-4" disabled={!typed.trim()}>
            <CornerDownLeft size={16} aria-hidden />
            <span className="sr-only sm:not-sr-only">Ask</span>
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {SAMPLE_COMMANDS.slice(0, variant === "hero" ? 4 : 3).map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => void submit(sample)}
              className="chip chip-neutral transition-colors hover:bg-mint hover:text-forest"
            >
              {sample}
            </button>
          ))}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-faint">
          {support === "no"
            ? "This browser cannot listen, so commands are typed. Nothing is sent anywhere except this app."
            : "Microphone audio goes to your browser's speech service. SehatSaathi only stores the transcript."}
        </p>
      </div>

      {notice && (
        <div
          role="alert"
          className="w-full rounded-[12px] border border-critical-line bg-critical-soft px-4 py-3 text-sm text-critical"
        >
          {notice}
        </div>
      )}

      {reply && (
        <div className="animate-rise w-full rounded-[12px] border border-mint-deep bg-mint/60 p-4">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest">
            <Sparkles size={13} aria-hidden />
            {reply.understood}
          </div>
          <p className="text-[0.9375rem] leading-relaxed text-ink">{reply.message}</p>
          {reply.action && (
            <button
              type="button"
              onClick={() => runAction(reply.action as Action)}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-forest underline decoration-forest/30 underline-offset-4 transition-colors hover:decoration-forest"
            >
              {reply.action.label}
              <ArrowUpRight size={14} aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export type VoiceAction = Action;
