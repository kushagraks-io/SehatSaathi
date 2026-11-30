/** Wispr Flow "Voice Interface API" — REST transcription endpoint. */
export const WISPR_ENDPOINT = "https://platform-api.wisprflow.ai/api/v1/dash/api";

/** Flow accepts at most 25 MB of base64 WAV (about six minutes of speech). */
export const WISPR_MAX_AUDIO_CHARS = 24_000_000;

/**
 * Flow takes ISO 639-1 codes ("en", "hi", "ml"), while the assistant stores
 * BCP 47 tags ("en-IN"). The primary subtag is the right one for Flow.
 */
export function wisprLanguageCode(tag: string | undefined): string {
  const primary = (tag ?? "").split("-")[0]?.trim().toLowerCase();
  return primary && /^[a-z]{2,3}$/.test(primary) ? primary : "en";
}
