import type { Metadata } from "next";
import { LogoMark } from "@/components/LogoMark";
import { hero, brand } from "@/data/site-copy";

export const metadata: Metadata = {
  title: "Instagram export · FullStack Studio",
  robots: { index: false, follow: false },
};

/** Fixed 4:5 canvas for Playwright export — uses live `font-display` / `font-sans`. */
export default function InstagramFirstPostExportPage() {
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
              "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(62,91,67,0.55) 0%, transparent 55%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 top-[28%] h-[420px] w-[420px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(104,239,63,0.22) 0%, transparent 70%)",
          }}
        />

        <div className="relative z-10 flex h-full flex-col justify-between px-20 pb-24 pt-[88px]">
          <div>
            <div className="flex items-center gap-4">
              <LogoMark className="h-12 w-12" tone="neon" />
              <span className="text-[22px] font-semibold tracking-[-0.02em]">
                {brand.shortName}
              </span>
            </div>

            <h1
              data-font-role="display"
              className="mt-12 font-display text-[132px] uppercase leading-[0.84] tracking-[-0.02em] text-white"
            >
              {hero.headlineStart}
              <br />
              <span className="whitespace-nowrap text-neon">
                {hero.headlineEmphasis} sell.
              </span>
            </h1>

            <p
              data-font-role="sans"
              className="mt-10 max-w-[720px] text-[32px] font-medium leading-snug tracking-[-0.01em] text-white/70"
            >
              {hero.subheadline}{" "}
              <span className="text-white">{hero.subheadlineEmphasis}</span>
            </p>
          </div>

          <div className="flex items-end justify-between gap-6">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-sage">
              Launch · Main Website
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