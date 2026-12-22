"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "@phosphor-icons/react";
import { hero } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";
import { GridTexture } from "@/components/brand/GridTexture";
import { HeroTypewriter } from "@/components/HeroTypewriter";
import { TechMarquee } from "@/components/graphics/TechMarquee";
import { HeroStage } from "@/components/hero3d/HeroStage";
import { enter } from "@/lib/motion";

/**
 * Homepage hero. The 3D crew stands under the copy inside a ring of objects;
 * the ring turns with the rotating headline word. The bottom padding is the
 * room the scene gets.
 */
export function Hero() {
  const reduce = useReducedMotion();
  const copyRef = useRef<HTMLDivElement>(null);
  const [word, setWord] = useState(0);

  return (
    <section className="relative min-h-[100dvh] overflow-hidden bg-white text-ink">
      <GridTexture tone="light" />
      {/* Neon light behind the crew. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-[radial-gradient(ellipse_55%_60%_at_50%_85%,rgba(104,239,63,0.3),transparent_75%)]"
      />
      <HeroStage word={word} copyRef={copyRef} />

      <div className="relative z-10 mx-auto max-w-[980px] px-6 pb-[116vw] pt-28 text-center sm:px-10 sm:pb-[70vw] sm:pt-32 sm:landscape:pb-[max(300px,52dvh)] lg:landscape:pb-[max(300px,calc(100dvh_-_430px))] lg:landscape:pt-28">
        <div ref={copyRef} className="flex flex-col items-center">
          <motion.h1
            {...enter(reduce, 0)}
            className="w-full shrink-0 font-display text-[11.3vw] uppercase leading-[0.88] tracking-[-0.03em] text-forest sm:text-[10vw] sm:landscape:w-max sm:landscape:max-w-[calc(100vw-1.5rem)] sm:landscape:text-[clamp(1.45rem,6.45vw,5.85rem)]"
          >
            <span className="block">{hero.headlineStart}</span>
            {/* Phones and portrait tablets: the rotating word gets its own line so the stack never reflows. */}
            <span className="block text-center sm:landscape:whitespace-nowrap">
              <span className="block whitespace-nowrap sm:landscape:inline">
                {hero.headlineBeforeWord}
              </span>{" "}
              <HeroTypewriter
                className="block whitespace-nowrap text-leaf sm:landscape:inline"
                phrases={hero.headlineRotations}
                onPhrase={setWord}
              />
            </span>
          </motion.h1>

          <motion.p
            {...enter(reduce, 0.1)}
            className="mt-6 max-w-[36rem] text-balance text-lg font-medium leading-snug text-body sm:mt-8 sm:max-w-[40rem] sm:text-2xl sm:landscape:mt-7 sm:landscape:max-w-[36rem] sm:landscape:text-xl lg:landscape:mt-3 lg:landscape:text-lg"
          >
            {hero.subheadline}{" "}
            <span className="text-ink">{hero.subheadlineEmphasis}</span>
          </motion.p>

          <motion.div
            {...enter(reduce, 0.18)}
            className="mt-8 grid w-full grid-cols-2 gap-3 sm:mt-9 sm:flex sm:w-auto sm:items-center sm:gap-4 lg:landscape:mt-4"
          >
            <Link
              href={hero.primaryHref}
              className={`${btnPrimary} group/btn h-14 w-full px-4 text-[17px] sm:w-auto sm:px-7 sm:portrait:min-w-[15rem]`}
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
              className="inline-flex h-14 w-full items-center justify-center rounded-action border border-ink/15 bg-white px-4 sm:px-7 text-[17px] font-medium text-ink transition-colors duration-200 hover:bg-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon active:scale-[0.99] sm:w-auto sm:portrait:min-w-[15rem]"
            >
              {hero.secondaryCta}
            </Link>
          </motion.div>

          <motion.div {...enter(reduce, 0.26)} className="-mx-6 mt-8 w-[calc(100%+3rem)] sm:-mx-10 sm:mt-10 sm:w-[calc(100%+5rem)] lg:landscape:hidden">
            <TechMarquee />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
