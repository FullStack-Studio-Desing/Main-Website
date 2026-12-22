"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CalendarCheck } from "@phosphor-icons/react";
import { closing } from "@/data/site-copy";
import type { CrewId } from "@/data/crew";
import { CtaPair } from "@/components/brand/CtaPair";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import {
  StickerBurst,
  StickerPill,
} from "@/components/graphics/BrandStickers";
import { DUR, EASE_OUT, reveal } from "@/lib/motion";

/**
 * Forest closing card for the homepage and every service page. Copy on the
 * left, a crew mascot rising out of a white arch on the right (white, so the
 * JPG background melts away on forest). From md the two sit side by side;
 * on phones the arch closes the card under the buttons.
 */
export function Closing({
  mascot = "panda",
  secondary = { label: closing.secondaryCta, href: closing.secondaryHref },
}: {
  mascot?: CrewId;
  /** Override where "See pricing" would point at the page it sits on. */
  secondary?: { label: string; href: string };
} = {}) {
  const reduce = useReducedMotion();

  return (
    <section
      id="closing"
      className="relative scroll-mt-24 overflow-hidden bg-forest py-20 lg:py-28"
      aria-labelledby="closing-heading"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 50% at 72% 20%, rgba(104,239,63,0.16) 0%, transparent 55%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 bottom-0 h-[320px] w-[320px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(62,91,67,0.7) 0%, transparent 70%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 22, filter: "blur(4px)" }}
        {...(reduce
          ? { animate: { opacity: 1, y: 0, filter: "blur(0px)" }, transition: { duration: 0 } }
          : {
              whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
              viewport: { once: true, amount: 0.3 },
              transition: { duration: DUR.slow, ease: EASE_OUT },
            })}
        className="relative mx-auto max-w-[1536px] px-6 sm:px-10"
      >
        <div className="group relative overflow-hidden rounded-[28px] bg-white/[0.04] ring-1 ring-white/10 transition-[box-shadow] duration-300 hover:ring-[color-mix(in_srgb,var(--color-neon)_35%,transparent)] lg:rounded-[32px]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
          />

          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-8 lg:gap-12">
            <div className="min-w-0 px-6 pt-12 sm:px-10 sm:pt-14 md:self-center md:pb-14 md:pr-0 lg:px-12 lg:pr-0 lg:py-16 xl:px-16 xl:pr-0">
              <StickerPill tone="neon">
                <CalendarCheck size={16} weight="duotone" />
                Ready when you are
              </StickerPill>

              {/* One phrase per line, sized so each phrase fits its line (no lone words). */}
              <h2
                id="closing-heading"
                className="mt-6 font-display text-[min(40px,calc((100vw-6rem)/8))] uppercase leading-[0.9] tracking-[-0.02em] text-white sm:text-[56px] md:text-[clamp(36px,5.3vw,48px)] lg:text-[clamp(56px,5.5vw,72px)] lg:leading-[0.88] xl:text-[80px]"
              >
                <span className="block">{closing.lineStart}</span>
                <span className="block text-neon">{closing.lineEmphasis}</span>
              </h2>

              <motion.p
                {...reveal(reduce, 0.06)}
                className="mt-5 max-w-[30rem] text-lg leading-snug text-white/75 sm:text-xl"
              >
                {closing.line}
              </motion.p>

              <CtaPair
                tone="dark"
                primary={{ label: closing.cta, href: "/contact" }}
                secondary={secondary}
                stack
                delay={0.12}
                className="mt-8 lg:mt-10"
              />
            </div>

            <div className="relative mx-auto mt-12 w-[220px] sm:w-[250px] md:mx-0 md:mr-10 md:mt-12 lg:mr-12 lg:w-[300px] xl:mr-16 xl:w-[340px]">
              <StickerBurst
                className="pointer-events-none absolute -right-3 top-[6%] z-10 h-9 w-9 lg:-right-4 lg:h-11 lg:w-11"
                tone="neon"
              />
              <StickerBurst
                className="pointer-events-none absolute -left-2 top-[34%] z-10 h-5 w-5"
                tone="sage"
              />
              {/* Arch doorway: the mascot rises out of it, cropped at the waist. */}
              <div className="relative aspect-[10/11] overflow-hidden rounded-t-full bg-white shadow-[0_0_90px_-24px_rgba(104,239,63,0.5)]">
                <CrewMascot
                  character={mascot}
                  crop="waist"
                  alt=""
                  enterFrom="bottom"
                  delay={0.1}
                  sizes="(min-width: 1280px) 480px, (min-width: 1024px) 420px, 350px"
                  className="absolute inset-x-0 bottom-0"
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
