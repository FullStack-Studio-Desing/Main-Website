import type { Metadata } from "next";
import { LogoMark } from "@/components/LogoMark";
import { brand } from "@/data/site-copy";

export const metadata: Metadata = {
  title: "Instagram export · Post 3 · FullStack Studio",
  robots: { index: false, follow: false },
};

const bracketGlyphs = ["{", "}", "<", "/", ">", ";"] as const;

/** Creative launch poster — dominant HELLO / WORLD type stack (wilder than post 2). */
export default function InstagramThirdPostExportPage() {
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
              "radial-gradient(ellipse 110% 80% at 38% 72%, rgba(104,239,63,0.14) 0%, transparent 55%), radial-gradient(circle at 92% 12%, rgba(62,91,67,0.55) 0%, transparent 42%), linear-gradient(118deg, rgba(18,35,20,0) 35%, rgba(39,63,43,0.4) 100%)",
          }}
        />

        <div
          aria-hidden
          className="pointer-events-none absolute -left-[18%] top-[8%] w-[136%] origin-center -rotate-[7deg] select-none font-display uppercase leading-[0.78] tracking-[-0.04em] text-white/[0.06]"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 320,
          }}
        >
          hello
          <br />
          world
        </div>

        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22]"
        >
          <defs>
            <pattern
              id="ig3-dots"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1.25" fill="var(--color-sage)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ig3-dots)" />
        </svg>

        <div
          aria-hidden
          className="pointer-events-none absolute -right-6 bottom-[22%] flex flex-col items-end gap-1 font-display leading-none text-neon/12"
          style={{ fontFamily: "var(--font-display)", fontSize: 148 }}
        >
          {bracketGlyphs.map((g) => (
            <span key={g} className="uppercase tracking-tight">
              {g}
            </span>
          ))}
        </div>

        <MotionSafeNeonSlash />

        <div className="relative z-10 flex h-full flex-col px-12 pb-[52px] pt-16">
          <BrandLockup />

          <div className="relative mt-6 flex min-h-0 flex-1 flex-col justify-center">
            <p
              aria-hidden
              className="pointer-events-none absolute left-[-4%] top-[4%] select-none font-display uppercase leading-[0.78] tracking-[-0.045em] text-neon/[0.12]"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 268,
                WebkitTextStroke: "2px rgba(104,239,63,0.15)",
              }}
            >
              world
            </p>

            <h1
              data-font-role="display"
              data-headline-export="main"
              className="relative z-10 font-display uppercase leading-[0.78] tracking-[-0.045em]"
            >
              <span
                className="block text-white"
                style={{ fontSize: 218, lineHeight: 0.78 }}
              >
                Hello
              </span>
              <span
                className="relative -ml-2 block text-neon drop-shadow-[0_0_48px_rgba(104,239,63,0.35)]"
                style={{ fontSize: 246, lineHeight: 0.76 }}
              >
                world
                <span
                  aria-hidden
                  className="absolute -right-2 top-[6%] font-display text-[120px] text-white/90"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  .
                </span>
              </span>
            </h1>

            <p
              data-font-role="sans"
              className="relative z-10 mt-12 max-w-[640px] pl-1 text-[32px] font-medium leading-snug tracking-[-0.01em] text-white/68"
            >
              The Main Website ships loud — forest, neon, and display type that
              actually{" "}
              <span className="text-white">sells the stack.</span>
            </p>

            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-4 right-0 flex items-center gap-3"
            >
              <span className="h-2 w-2 rounded-full bg-neon shadow-[0_0_16px_rgba(104,239,63,0.8)]" />
              <span className="text-[13px] font-medium uppercase tracking-[0.22em] text-sage/90">
                v1 · main site live
              </span>
            </div>
          </div>

          <motionSafeFooterRow />
        </div>
      </div>
    </div>
  );
}

function BrandLockup() {
  return (
    <div
      data-export-logo="brand-lockup"
      className="flex w-fit items-center gap-4 rounded-2xl border border-white/12 bg-white/[0.05] px-5 py-4 pr-7 backdrop-blur-sm"
    >
      <LogoMark className="h-[56px] w-[56px] shrink-0" tone="neon" />
      <span className="text-[30px] font-semibold tracking-[-0.02em] text-white">
        {brand.shortName}
      </span>
    </div>
  );
}

function MotionSafeNeonSlash() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-[8%] top-[38%] h-[4px] w-[540px] origin-left -rotate-[24deg] rounded-full bg-gradient-to-r from-transparent via-neon/55 to-transparent opacity-80"
    />
  );
}

function motionSafeFooterRow() {
  return (
    <div className="flex items-end justify-between gap-8 pt-6">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-sage">
        Post 03 · Hello stack
      </p>
      <p className="text-[15px] font-medium tracking-[0.06em] text-sage">
        fullstackstudiodesign.com
      </p>
    </div>
  );
}