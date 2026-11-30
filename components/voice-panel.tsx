"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CornerDownLeft, Sparkles } from "lucide-react";
import { VoiceRing, type RingState } from "@/components/voice-ring";
import { SAMPLE_COMMANDS } from "@/lib/command-engine";
import { readPreferences } from "@/lib/preferences";
import {
  blobToBase64,
  isRecordingSupported,
  startCommandRecording,
  toWisprWav,
  type RecordingSession,
} from "@/lib/audio";

type Action =
  | { type: "navigate"; href: string; label: string }
  | { type: "add_patient"; label: string };

type Reply = { transcript: string; understood: string; message: string; action?: Action };

function microphoneMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Microphone access was blocked. Allow it in the address bar, or type the command instead.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No microphone was found on this device. Type the command instead.";
  }
  if (name === "NotReadableError") {
    return "Another app is using the microphone. Close it and try again, or type the command.";
  }
  return "The microphone could not start. Type the command instead.";
}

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
  const [heard, setHeard] = useState("");
  const [typed, setTyped] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [support, setSupport] = useState<"checking" | "yes" | "no">("checking");
  const sessionRef = useRef<RecordingSession | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSupport(isRecordingSupported() ? "yes" : "no");
  }, []);

  useEffect(() => {
    onStateChange?.(phase);
  }, [phase, onStateChange]);

  useEffect(() => {
    return () => {
      sessionRef.current?.cancel();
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
    setNeedsSignIn(false);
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
        setNeedsSignIn(response.status === 401);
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

  const listen = useCallback(async () => {
    if (support === "no") {
      setNotice("This browser cannot use the microphone. Type the command below instead.");
      inputRef.current?.focus();
      return;
    }

    setReply(null);
    setNotice(null);
    setNeedsSignIn(false);
    setHeard("");
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();

    try {
      const session = await startCommandRecording();
      sessionRef.current = session;
      setPhase("listening");

      const blob = await session.done;
      sessionRef.current = null;
      setPhase("processing");

      const wav = await toWisprWav(blob);
      const response = await fetch("/api/voice/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio: await blobToBase64(wav),
          language: readPreferences().speechLanguage,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setPhase("error");
        setNeedsSignIn(response.status === 401);
        setNotice(
          typeof data?.error === "string"
            ? data.error
            : "Wispr Flow could not transcribe that. Try again, or type the command.",
        );
        return;
      }

      const transcript = typeof data?.transcript === "string" ? data.transcript.trim() : "";
      if (!transcript) {
        setPhase("idle");
        setNotice("I did not catch any words. Try again, or type the command.");
        return;
      }

      setHeard(transcript);
      await submit(transcript);
    } catch (error) {
      sessionRef.current = null;
      if (error instanceof DOMException && error.name === "AbortError") {
        setPhase("idle");
        return;
      }
      setPhase("error");
      setNotice(
        error instanceof DOMException ? microphoneMessage(error) : "The recording could not be sent. Try again.",
      );
    }
  }, [submit, support]);

  const listening = phase === "listening";
  const busy = phase === "processing";

  const ring = (
    <button
      type="button"
      onClick={listening ? () => sessionRef.current?.stop() : () => void listen()}
      disabled={busy}
      className="group relative rounded-full transition-transform duration-200 ease-out hover:scale-[1.02] active:scale-[0.99] disabled:cursor-wait disabled:hover:scale-100"
      aria-label={listening ? "Stop listening" : "Start voice command"}
    >
      <VoiceRing state={phase} size={variant === "hero" ? 300 : 208} />
      <span className="absolute inset-x-0 -bottom-1 text-center text-xs font-medium uppercase tracking-[0.16em] text-muted">
        {listening ? "Tap to stop" : busy ? "Transcribing" : "Tap to speak"}
      </span>
    </button>
  );

  const transcriptLine = listening
    ? "Listening — speak, then pause."
    : busy
      ? heard || "Transcribing with Wispr Flow…"
      : reply?.transcript ?? "Say something like “show patients who need attention”.";

  return (
    <div className={variant === "hero" ? "flex flex-col items-center gap-7" : "flex flex-col gap-5"}>
      <div className={variant === "hero" ? "pt-2" : ""}>{ring}</div>

      <div className="w-full">
        <div
          className="min-h-[3.25rem] rounded-[12px] border border-border bg-bg/70 px-4 py-3 text-[0.9375rem] leading-snug text-ink"
          aria-live="polite"
        >
          <span className="text-muted">{transcriptLine}</span>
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
            ? "This browser cannot record audio, so commands are typed. Nothing is sent anywhere except this app."
            : "Audio is transcribed by Wispr Flow and then discarded. SehatSaathi only keeps the transcript."}
        </p>
      </div>

      {notice && (
        <div
          role="alert"
          className="w-full rounded-[12px] border border-critical-line bg-critical-soft px-4 py-3 text-sm text-critical"
        >
          <p>{notice}</p>
          {needsSignIn && (
            <Link
              href="/login"
              className="mt-2 inline-flex items-center gap-1.5 font-medium underline decoration-critical/40 underline-offset-4 transition-colors hover:decoration-critical"
            >
              Sign in to continue
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          )}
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
