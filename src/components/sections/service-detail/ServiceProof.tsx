"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChartLineUp } from "@phosphor-icons/react";
import type { ServicePage } from "@/data/service-pages";
import { reveal } from "@/lib/motion";
import { LoopingCompare } from "@/components/graphics/LoopingCompare";
import { GridTexture } from "@/components/brand/GridTexture";
import { GlowBlob } from "@/components/brand/GlowBlob";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { CtaPair } from "@/components/brand/CtaPair";

/**
 * Forest banner with the service's before/after card, laid out like the
 * homepage free audit: side by side from xl, stacked (card centred) below.
 */
export function ServiceProof({ page }: { page: ServicePage }) {
  const reduce = useReducedMotion();
  const hook = page.compareHook;

  return (
    <section className="relative flex min-h-[100dvh] items-center overflow-hidden bg-forest py-20 text-white sm:py-24">
      <GridTexture />

      <div className="relative mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-12 px-6 sm:px-10 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-24">
        <div className="sm:mx-auto sm:max-w-[720px] sm:text-center xl:mx-0 xl:text-left">
          <Eyebrow
            tone="dark"
            icon={<ChartLineUp size={20} weight="bold" className="text-forest" aria-hidden />}
            className="sm:justify-center xl:justify-start"
          >
            Before and after
          </Eyebrow>

          <DisplayHeading
            size="banner"
            tone="dark"
            emphasis={hook.emphasis}
            delay={0.05}
            className="mt-6 [text-wrap:balance]"
          >
            {hook.headline}
          </DisplayHeading>

          <motion.p
            {...reveal(reduce, 0.1)}
            className="mt-6 text-xl leading-snug text-white/80 [text-wrap:balance] sm:mx-auto sm:max-w-[34rem] sm:text-2xl xl:mx-0"
          >
            {hook.line}
          </motion.p>

          <CtaPair
            tone="dark"
            size="lg"
            primary={page.compareCta}
            note="No cost. No obligation."
            delay={0.16}
            className="mt-10 sm:justify-center xl:justify-start"
          />
        </div>

        <motion.div
          {...reveal(reduce, 0.1)}
          className="relative mx-auto w-full max-w-[720px] xl:max-w-none"
        >
          <GlowBlob />
          <div className="relative">
            <LoopingCompare {...page.compare} />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
