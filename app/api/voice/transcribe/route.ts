import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { currentCaregiver } from "@/lib/session";
import { WISPR_ENDPOINT, WISPR_MAX_AUDIO_CHARS, wisprLanguageCode } from "@/lib/wispr";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UPSTREAM_TIMEOUT_MS = 30_000;

/**
 * Patient names are the words the assistant is most likely to mishear, so they
 * are passed to Flow as dictionary context. A database failure here must not
 * block transcription.
 */
async function patientNames(caregiverId: string): Promise<string[]> {
  try {
    const rows = await query<{ full_name: string }>(
      "select full_name from patients where caregiver_id = $1 order by full_name limit 40",
      [caregiverId],
    );
    return rows.map((row) => row.full_name).filter(Boolean);
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  const caregiver = await currentCaregiver();
  if (!caregiver) {
    return NextResponse.json({ error: "Sign in to use the microphone." }, { status: 401 });
  }

  const apiKey = process.env.WISPR_FLOW_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Voice input: key not set. Add WISPR_FLOW_API_KEY to this server, or type the command below.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON with an audio field." }, { status: 400 });
  }

  const payload = body as { audio?: unknown; language?: unknown } | null;
  const audio = typeof payload?.audio === "string" ? payload.audio.trim() : "";
  if (!audio) {
    return NextResponse.json({ error: "No audio was received. Try again." }, { status: 400 });
  }
  if (audio.length > WISPR_MAX_AUDIO_CHARS) {
    return NextResponse.json({ error: "That recording is too long. Try a shorter command." }, { status: 413 });
  }

  const language = wisprLanguageCode(typeof payload?.language === "string" ? payload.language : undefined);
  const names = await patientNames(caregiver.id);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstream = await fetch(WISPR_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        audio,
        language: [language],
        context: {
          app: { type: "other" },
          dictionary_context: names,
        },
      }),
      cache: "no-store",
      signal: controller.signal,
    });

    if (upstream.status === 401 || upstream.status === 403) {
      console.error("wispr flow rejected the API key", upstream.status);
      return NextResponse.json(
        { error: "Wispr Flow rejected this server's API key. Check WISPR_FLOW_API_KEY." },
        { status: 502 },
      );
    }
    if (upstream.status === 413) {
      return NextResponse.json({ error: "That recording is too long. Try a shorter command." }, { status: 413 });
    }
    if (!upstream.ok) {
      console.error("wispr flow transcription failed", upstream.status);
      return NextResponse.json(
        { error: "Wispr Flow could not transcribe that. Try again, or type the command." },
        { status: 502 },
      );
    }

    const data = (await upstream.json()) as { text?: string };
    const transcript = typeof data.text === "string" ? data.text.trim() : "";
    if (!transcript) {
      return NextResponse.json(
        { error: "I did not catch any words there. Try again, or type the command." },
        { status: 422 },
      );
    }

    return NextResponse.json({ transcript }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json({ error: "Wispr Flow took too long. Try again." }, { status: 504 });
    }
    console.error("voice transcription failed", error);
    return NextResponse.json(
      { error: "The assistant could not reach Wispr Flow. Try again in a moment." },
      { status: 502 },
    );
  } finally {
    clearTimeout(timer);
  }
}
