type RingState = "idle" | "listening" | "processing" | "speaking" | "error";

const TONE: Record<RingState, { core: string; glow: string; ring: string; bar: string }> = {
  idle: {
    core: "radial-gradient(circle at 32% 28%, #2f8f6b 0%, #174c3b 62%, #10382b 100%)",
    glow: "rgba(35, 121, 91, 0.18)",
    ring: "rgba(35, 121, 91, 0.22)",
    bar: "rgba(255,255,255,0.72)",
  },
  listening: {
    core: "radial-gradient(circle at 32% 28%, #45a97f 0%, #1d6a50 58%, #12402f 100%)",
    glow: "rgba(35, 121, 91, 0.3)",
    ring: "rgba(35, 121, 91, 0.38)",
    bar: "#eafaf1",
  },
  processing: {
    core: "radial-gradient(circle at 32% 28%, #3f7f8a 0%, #1d5a63 60%, #123f45 100%)",
    glow: "rgba(29, 90, 99, 0.22)",
    ring: "rgba(35, 121, 91, 0.3)",
    bar: "rgba(255,255,255,0.6)",
  },
  speaking: {
    core: "radial-gradient(circle at 32% 28%, #3fa07a 0%, #1f6b52 60%, #10382b 100%)",
    glow: "rgba(35, 121, 91, 0.26)",
    ring: "rgba(35, 121, 91, 0.34)",
    bar: "#f4fffa",
  },
  error: {
    core: "radial-gradient(circle at 32% 28%, #c2554f 0%, #8f2c27 62%, #6d201c 100%)",
    glow: "rgba(168, 50, 45, 0.22)",
    ring: "rgba(168, 50, 45, 0.3)",
    bar: "rgba(255,255,255,0.8)",
  },
};

const BARS = [0.9, 0.55, 0.42, 0.75, 1, 0.62, 0.4];

function MicGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  );
}

export function VoiceRing({
  state = "idle",
  size = 220,
  className = "",
}: {
  state?: RingState;
  size?: number;
  className?: string;
}) {
  const tone = TONE[state];
  const core = Math.round(size * 0.62);
  const active = state === "listening" || state === "speaking";

  return (
    <div
      className={`relative grid place-items-center ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Voice assistant ${state}`}
    >
      <span
        className="absolute inset-0 rounded-full"
        style={{ background: tone.glow, animation: "breathe 4.6s ease-in-out infinite" }}
      />
      <span
        className="absolute rounded-full border"
        style={{
          inset: size * 0.06,
          borderColor: tone.ring,
          animation: state === "processing" ? "breathe 1.6s ease-in-out infinite" : undefined,
        }}
      />
      <span
        className="absolute rounded-full border"
        style={{ inset: size * 0.14, borderColor: tone.ring, opacity: 0.7 }}
      />
      <div
        className="relative grid place-items-center rounded-full text-white shadow-[0_18px_40px_-18px_rgba(16,56,43,0.6)]"
        style={{ width: core, height: core, background: tone.core }}
      >
        {active ? (
          <div className="flex items-center gap-[3px]" style={{ height: core * 0.34 }}>
            {BARS.map((scale, index) => (
              <span
                key={index}
                style={{
                  width: Math.max(3, size * 0.018),
                  height: "100%",
                  borderRadius: 999,
                  background: tone.bar,
                  transform: `scaleY(${scale * 0.5})`,
                  animation: `bar-dance ${560 + index * 90}ms ease-in-out ${index * 60}ms infinite`,
                  transformOrigin: "center",
                }}
              />
            ))}
          </div>
        ) : (
          <span style={{ opacity: state === "processing" ? 0.55 : 0.92 }}>
            <MicGlyph size={core * 0.3} />
          </span>
        )}
      </div>
    </div>
  );
}

export type { RingState };
