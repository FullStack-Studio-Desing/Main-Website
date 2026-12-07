"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "@phosphor-icons/react";
import { hero } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";
import { HeroTypewriter } from "@/components/HeroTypewriter";
import { TechMarquee } from "@/components/graphics/TechMarquee";

const ease = [0.16, 1, 0.3, 1] as const;

/** Served from /public so the clip is available before it is mirrored to R2. */
const HERO_VIDEO = "/videos/hero-crew.mp4?v=2";
const HERO_POSTER = "/images/hero-crew-poster.jpg";

export function Hero() {
  const reduce = useReducedMotion();

  const enter = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0.01, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease },
        };

  return (
    <section className="relative min-h-[100dvh] overflow-hidden bg-white text-ink lg:h-[100dvh]">
      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-[980px] flex-col items-center justify-center px-6 pb-[80vw] pt-28 text-center sm:px-10 sm:pb-[34vh] sm:pt-32 lg:h-full lg:justify-end lg:pb-[54vh] lg:pt-28">
        <motion.h1
          {...enter(0)}
          className="w-full shrink-0 font-display text-[11.3vw] uppercase leading-[0.88] tracking-[-0.03em] text-forest sm:w-max sm:max-w-[calc(100vw-1.5rem)] sm:text-[clamp(1.45rem,6.45vw,5.85rem)]"
        >
          <span className="block">{hero.headlineStart}</span>
          {/* Phones: the rotating word gets its own line so the stack never reflows. */}
          <span className="block text-center sm:whitespace-nowrap">
            <span className="block whitespace-nowrap sm:inline">
              {hero.headlineBeforeWord}
            </span>{" "}
            <HeroTypewriter
              className="block whitespace-nowrap text-leaf sm:inline"
              phrases={hero.headlineRotations}
            />
          </span>
        </motion.h1>

        <motion.p
          {...enter(0.1)}
          className="mt-6 max-w-[36rem] text-balance text-lg font-medium leading-snug text-body sm:mt-7 sm:text-xl lg:mt-3 lg:text-lg"
        >
          {hero.subheadline}{" "}
          <span className="text-ink">{hero.subheadlineEmphasis}</span>
        </motion.p>

        <motion.div
          {...enter(0.18)}
          className="mt-8 flex w-full flex-col items-center gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:gap-4 lg:mt-4"
        >
          <Link
            href={hero.primaryHref}
            className={`${btnPrimary} group/btn h-14 w-full px-7 text-[17px] sm:w-auto`}
          >
            {hero.primaryCta}
            <ArrowRight
              size={20}
              weight="bold"
              className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
              aria-hidden
            />
          </Link>
          <Link
            href={hero.secondaryHref}
            className="inline-flex h-14 w-full items-center justify-center rounded-action border border-ink/15 bg-white px-7 text-[17px] font-medium text-ink transition-colors duration-200 hover:bg-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon active:scale-[0.99] sm:w-auto"
          >
            {hero.secondaryCta}
          </Link>
        </motion.div>

        <motion.div {...enter(0.26)} className="-mx-6 mt-8 w-[calc(100%+3rem)] sm:-mx-10 sm:mt-10 sm:w-[calc(100%+5rem)] lg:landscape:hidden">
          <TechMarquee />
        </motion.div>
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex justify-center"
      >
        <video
          src={HERO_VIDEO}
          poster={HERO_POSTER}
          muted
          loop
          playsInline
          autoPlay={!reduce}
          preload={reduce ? "metadata" : "auto"}
          disablePictureInPicture
          className="block h-auto w-[285vw] max-w-none select-none sm:w-[128vw] lg:w-[min(138vw,2100px)] lg:shrink-0 lg:translate-y-16"
        />
      </div>
    </section>
  );
}
