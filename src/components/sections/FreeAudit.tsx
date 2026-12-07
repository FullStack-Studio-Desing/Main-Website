"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "@phosphor-icons/react";
import { audit } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";
import { reveal } from "@/lib/motion";
import { LoopingCompare } from "@/components/graphics/LoopingCompare";
import { GridTexture } from "@/components/brand/GridTexture";
import { GlowBlob } from "@/components/brand/GlowBlob";
import { BrandLogoRow } from "@/components/graphics/BrandLogoRow";

/** The sample report, fed from site copy. */
function SampleReport() {
  const s = audit.sample;
  return (
    <LoopingCompare
      url={s.url}
      beforeLabel={s.before}
      afterLabel={s.after}
      label={`${s.label} \u00b7 ${s.business}`}
      score={{ ...s.score, label: s.scoreLabel }}
      chart={{ label: s.trafficLabel, value: s.traffic, trend: s.trafficTrend }}
      rings={s.metrics}
      rowsLabel={s.keywordsLabel}
      rows={s.keywords}
      quoteRows
      footnote={s.footnote}
    />
  );
}

/** Free audit offer with a before/after sample report. Sits right under the hero. */
export function FreeAudit() {
  const reduce = useReducedMotion();

  return (
    <section
      id="free-audit"
      className="relative flex min-h-[100dvh] scroll-mt-24 items-center overflow-hidden bg-forest py-20 text-white sm:py-24"
    >
      {/* Faint grid for texture, fading out toward the edges. */}
      <GridTexture />

      <div className="relative mx-auto grid w-full max-w-[1360px] items-center gap-12 px-6 sm:px-10 xl:grid-cols-[5fr_6fr] xl:gap-24">
        <div>
          <motion.h2
            {...reveal(reduce, 0)}
            className="font-display text-[15vw] uppercase leading-[0.88] tracking-[-0.03em] sm:text-[88px] xl:text-[min(92px,6.5vw)]"
          >
            {audit.headline} <span className="text-neon">{audit.headlineEmphasis}</span>
          </motion.h2>

          <motion.span
            {...reveal(reduce, 0.08)}
            className="mt-7 inline-flex items-center rounded-full bg-neon px-5 py-2 font-display text-[26px] uppercase leading-none tracking-[-0.01em] text-forest sm:text-[30px]"
          >
            {audit.badge}
          </motion.span>

          <motion.p {...reveal(reduce, 0.1)} className="mt-6 max-w-[34rem] text-xl leading-snug text-white/80 sm:text-2xl">
            {audit.intro}
          </motion.p>

          <motion.div {...reveal(reduce, 0.2)} className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
            <Link
              href={audit.ctaHref}
              className={`${btnPrimary} group/btn h-16 w-full px-9 text-lg sm:w-auto`}
            >
              {audit.cta}
              <ArrowRight
                size={22}
                weight="bold"
                className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
                aria-hidden
              />
            </Link>
            <span className="text-center text-base font-medium text-white/70 sm:text-left">{audit.ctaNote}</span>
          </motion.div>

          <BrandLogoRow
            label={audit.toolsLabel}
            logos={audit.tools.map((t) => ({ ...t, src: t.logo }))}
            tone="dark"
            delay={0.25}
            className="mt-10 border-t border-white/10 pt-8"
          />
        </div>

        <motion.div {...reveal(reduce, 0.1)} className="relative mx-auto w-full max-w-[720px] xl:max-w-none">
          {/* Neon glow behind the report. */}
          <GlowBlob />
          <div className="relative">
            <SampleReport />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
