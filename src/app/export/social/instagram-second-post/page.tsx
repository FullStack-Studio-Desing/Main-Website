import type { Metadata } from "next";
import { LogoMark } from "@/components/LogoMark";
import { hero, brand } from "@/data/site-copy";

export const metadata: Metadata = {
  title: "Instagram export · Post 2 · FullStack Studio",
  robots: { index: false, follow: false },
};

const ringRadii = [320, 252, 184, 116] as const;
const rotationWords = hero.headlineRotations;

/** Creative stack poster — rings, 24/7 ghost metric, rotation ladder. */
export default function InstagramSecondPostExportPage() {
  return (
    <div id="instagram-export-root" className="min-h-0 bg-forest">
      <div
        className="relative box-content overflow-hidden bg-forest text-white"
        style={{ width: 1080, height: 1350 }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 85% 60% at 72% 58%, rgba(62,91,67,0.5) 0%, transparent 62%), linear-gradient(165deg, rgba(18,35,20,0) 40%, rgba(39,63,43,0.35) 100%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-32 top-[18%] h-[520px] w-[520px] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(104,239,63,0.18) 0%, transparent 68%)",
          }}
        />

        <svg
          aria-hidden
          className="pointer-events-none absolute right-[-48px] top-[172px]"
          width={640}
          height={640}
          viewBox="0 0 640 640"
          fill="none"
        >
          {ringRadii.map((r, i) => (
            <circle
              key={r}
              cx={320}
              cy={320}
              r={r}
              stroke={`color-mix(in srgb, var(--color-sage) ${22 + i * 10}%, transparent)`}
              strokeWidth={i === 0 ? 2 : 1.5}
            />
          ))}
          <circle
            cx={320}
            cy={48}
            r={8}
            fill="var(--color-neon)"
            opacity={0.85}
          />
          <circle
            cx={592}
            cy={392}
            r={5}
            fill="var(--color-mint)"
            opacity={0.75}
          />
          <text
            x={320}
            y={348}
            textAnchor="middle"
            className="fill-neon/20 font-display text-[96px] uppercase tracking-[-0.04em]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            24/7
          </text>
        </svg>

        <MotionSafeRotationLadder />

        <div className="relative z-10 flex h-full flex-col px-16 pb-20 pt-20">
          <MotionSafeTopRow />

          <div className="mt-auto max-w-[720px] pb-4">
            <h1
              data-font-role="display"
              data-headline-export="main"
              className="font-display text-[152px] uppercase leading-[0.84] tracking-[-0.02em] text-white"
            >
              Built
              <br />
              <span className="text-white/95">to</span>
              <br />
              <span className="whitespace-nowrap text-neon">win.</span>
            </h1>

            <p
              data-font-role="sans"
              className="mt-10 max-w-[640px] text-[34px] font-medium leading-snug tracking-[-0.01em] text-white/70"
            >
              Websites, ads, and automations — one crew, shipped every month.{" "}
              <span className="text-white">{hero.subheadlineEmphasis}</span>
            </p>
          </div>

          <div className="flex items-end justify-between gap-8">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-sage">
              Post 02 · Growth stack
            </p>
            <p className="text-[15px] font-medium tracking-[0.06em] text-sage">
              fullstackstudiodesign.com
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Static fragments kept in small components for readable JSX (no client JS). */
function MotionSafeTopRow() {
  return (
    <div className="flex items-start justify-between gap-6">
      <div
        data-export-logo="brand-lockup"
        className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 pr-6 backdrop-blur-sm"
      >
        <LogoMark className="h-[56px] w-[56px] shrink-0" tone="neon" />
        <span className="text-[30px] font-semibold tracking-[-0.02em] text-white">
          {brand.shortName}
        </span>
      </div>
      <svg
        aria-hidden
        viewBox="0 0 36 36"
        className="h-10 w-10 shrink-0 opacity-90"
        fill="none"
      >
        <path
          d="M18 4 29 10.5 18 17 7 10.5 18 4Z"
          stroke="var(--color-neon)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M7 15.5 18 22 29 15.5M7 21 18 27.5 29 21"
          stroke="var(--color-neon)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.65}
        />
      </svg>
    </div>
  );
}

function MotionSafeRotationLadder() {
  return (
    <div
          aria-hidden
          className="pointer-events-none absolute right-14 top-[220px] z-20 flex flex-col items-end gap-5"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-sage/80">
        Hero rotates
      </p>
      {rotationWords.map((word) => {
        const active = word === "win.";
        return (
          <span
            key={word}
            className={`font-display text-[44px] uppercase leading-none tracking-[-0.02em] ${
              active
                ? "text-neon drop-shadow-[0_0_28px_rgba(104,239,63,0.45)]"
                : "text-white/22"
            }`}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}