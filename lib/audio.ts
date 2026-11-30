/**
 * Microphone capture for the voice assistant.
 *
 * Flow only accepts 16 kHz mono PCM16 WAV, so the browser's compressed
 * recording is decoded and resampled here before it leaves the device.
 */

const TARGET_SAMPLE_RATE = 16_000;
const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];

/** Root-mean-square level that counts as speech rather than room noise. */
const SPEECH_RMS = 0.02;
/** Stop once the speaker has been quiet this long after saying something. */
const SILENCE_AFTER_SPEECH_MS = 1_600;
/** Give up when nothing louder than room noise arrived at all. */
const NO_SPEECH_TIMEOUT_MS = 7_000;
const MAX_RECORDING_MS = 45_000;

export type RecordingSession = {
  /** Resolves with the recorded audio once the session stops. */
  done: Promise<Blob>;
  /** Stop now and keep what was recorded. */
  stop: () => void;
  /** Stop and reject `done` with an AbortError. */
  cancel: () => void;
};

export function isRecordingSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type));
}

/** Opens the microphone and records until a pause, a tap, or the time limit. */
export async function startCommandRecording(): Promise<RecordingSession> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });

  const mimeType = pickMimeType();
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  let settle: (blob: Blob) => void = () => {};
  let fail: (error: unknown) => void = () => {};
  const done = new Promise<Blob>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });

  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  void context.resume().catch(() => {});

  let stopped = false;
  let cancelled = false;
  let heardSpeech = false;
  let lastSpeechAt = 0;
  const startedAt = Date.now();

  const teardown = () => {
    window.clearInterval(watchdog);
    stream.getTracks().forEach((track) => track.stop());
    void context.close().catch(() => {});
  };

  const complete = () => {
    teardown();
    if (cancelled) {
      fail(new DOMException("Recording cancelled", "AbortError"));
      return;
    }
    settle(new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" }));
  };
  recorder.onstop = complete;

  const finish = (asCancelled: boolean) => {
    if (stopped) return;
    stopped = true;
    cancelled = asCancelled;
    if (recorder.state === "inactive") {
      complete();
      return;
    }
    try {
      recorder.stop();
    } catch {
      complete();
    }
  };

  const watchdog = window.setInterval(() => {
    if (stopped) return;
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (let i = 0; i < samples.length; i += 1) sum += samples[i] * samples[i];
    const rms = Math.sqrt(sum / samples.length);
    const now = Date.now();
    if (rms > SPEECH_RMS) {
      heardSpeech = true;
      lastSpeechAt = now;
    }
    if (now - startedAt >= MAX_RECORDING_MS) finish(false);
    else if (heardSpeech && now - lastSpeechAt >= SILENCE_AFTER_SPEECH_MS) finish(false);
    else if (!heardSpeech && now - startedAt >= NO_SPEECH_TIMEOUT_MS) finish(false);
  }, 100);

  recorder.start(200);

  return {
    done,
    stop: () => finish(false),
    cancel: () => finish(true),
  };
}

/** Decodes any recorded format and re-encodes it as 16 kHz mono PCM16 WAV. */
export async function toWisprWav(blob: Blob): Promise<Blob> {
  const bytes = await blob.arrayBuffer();
  const decodeContext = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await decodeContext.decodeAudioData(bytes);
  } finally {
    void decodeContext.close().catch(() => {});
  }

  const frames = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
  const offline = new OfflineAudioContext(1, frames, TARGET_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const rendered = await offline.startRendering();
  return encodeWav(rendered.getChannelData(0), TARGET_SAMPLE_RATE);
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const step = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += step) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + step));
  }
  return btoa(binary);
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return new Blob([view], { type: "audio/wav" });
}
