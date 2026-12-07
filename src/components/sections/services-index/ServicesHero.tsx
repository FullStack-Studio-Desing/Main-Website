"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { CtaPair } from "@/components/brand/CtaPair";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { StickerBurst } from "@/components/graphics/BrandStickers";
import { crew } from "@/data/crew";
import { getService } from "@/data/site-copy";
import { heroCrew, servicesHero as copy } from "@/data/services-index";
import { enter } from "@/lib/motion";

/**
 * White 100dvh hero. The four crew members stand along the bottom edge as
 * separate images (so each one can lift and name its service on hover).
 *
 * `--mw` is one mascot's square width. 70% of it shows above the fold line,
 * the rest is clipped by the section; the copy reserves that height as bottom
 * padding. Phones show the middle two, like the homepage hero; landscape
 * screens size the crew by the viewport height so the copy always fits.
 */
export function ServicesHero() {
  const reduce = useReducedMotion();

  return (
    <section
      data-hero
      className="relative min-h-[100dvh] overflow-hidden bg-white text-ink [--mw:112vw] sm:[--mw:64vw] sm:landscape:[--mw:min(32vw,calc((100dvh-440px)/0.7))] lg:landscape:[--mw:min(38vw,calc((100dvh-470px)/0.7))]"
    >
      <StickerBurst
        className="pointer-events-none absolute left-[9%] top-[22%] hidden h-10 w-10 lg:block"
        tone="neon"
      />
      <StickerBurst
        className="pointer-events-none absolute right-[10%] top-[30%] hidden h-7 w-7 lg:block"
        tone="sage"
      />

      <div className="pointer-events-none relative z-10 mx-auto flex min-h-[100dvh] max-w-[1100px] flex-col items-center justify-center px-6 pb-[calc(var(--mw)*0.7+1.5rem)] pt-28 text-center sm:px-10 sm:pt-32 lg:landscape:pt-28 [&>*]:pointer-events-auto">
        <DisplayHeading
          as="h1"
          size="hero"
          entrance="enter"
          className="text-[14.5vw] leading-[0.88] text-forest sm:portrait:text-[14vw]"
          emphasis={<span className="block">{copy.emphasis}</span>}
        >
          <span className="block sm:landscape:whitespace-nowrap">
            {copy.headline}
          </span>
        </DisplayHeading>

        <motion.p
          {...enter(reduce, 0.1)}
          className="mt-6 max-w-[34rem] text-balance text-lg font-medium leading-snug text-body sm:mt-8 sm:text-2xl sm:landscape:mt-6 sm:landscape:text-xl"
        >
          {copy.sub}
        </motion.p>

        <CtaPair
          primary={copy.primary}
          secondary={copy.secondary}
          align="center"
          entrance="enter"
          delay={0.18}
          className="mt-8 w-full sm:mt-9 sm:w-auto sm:landscape:mt-7"
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--mw)*-0.3)] z-0 flex justify-center">
        {heroCrew.map((m, i) => {
          const label = getService(m.slug)?.shortLabel ?? "";
          return (
            <div
              key={m.id}
              className="group/m relative w-[var(--mw)] shrink-0 -mx-[calc(var(--mw)*0.21)]"
            >
              {/* Multiply melts each white square into its neighbours. */}
              <div className="mix-blend-multiply transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/m:-translate-y-2">
                <CrewMascot
                  character={m.id}
                  enterFrom="bottom"
                  onMount
                  delay={0.15 + i * 0.08}
                  priority
                  alt=""
                  sizes="(min-width: 1024px) 38vw, (min-width: 640px) 64vw, 112vw"
                />
              </div>
              <span
                aria-hidden
                className="absolute left-1/2 top-[-1%] -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium text-white opacity-0 shadow-[0_8px_24px_rgba(18,35,20,0.18)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/m:translate-y-0 group-hover/m:opacity-100"
              >
                {label}
              </span>
              <Link
                href={`/services/${m.slug}`}
                aria-label={`${crew[m.id].name}: ${label}`}
                className="pointer-events-auto absolute inset-y-0 left-[24%] right-[24%] rounded-[40px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon"
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
