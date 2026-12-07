"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Chapter } from "@/components/brand/Chapter";
import { CtaPair } from "@/components/brand/CtaPair";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { StickerBurst } from "@/components/graphics/BrandStickers";
import { servicesClosing as copy } from "@/data/services-index";
import { reveal } from "@/lib/motion";

/**
 * White closing CTA (the free audit above it is forest, so no forest here).
 * The owl stands on the bottom edge, cropped at the waist.
 */
export function ServicesClosing() {
  const reduce = useReducedMotion();

  return (
    <Chapter tone="white" className="pb-0 sm:pb-0 lg:pb-0" containerClassName="max-w-[1280px]">
      <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
        <div className="text-center lg:self-center lg:pb-16 lg:text-left">
          <DisplayHeading
            emphasis={copy.emphasis}
            className="mx-auto max-w-[11ch] lg:mx-0"
          >
            {copy.headline}
          </DisplayHeading>
          <motion.p
            {...reveal(reduce, 0.08)}
            className="mx-auto mt-5 max-w-[30rem] text-xl leading-snug text-body sm:text-2xl lg:mx-0"
          >
            {copy.line}
          </motion.p>
          <CtaPair
            primary={copy.primary}
            secondary={copy.secondary}
            delay={0.14}
            className="mt-9 sm:justify-center lg:justify-start"
          />
        </div>

        <div className="relative mx-auto w-[min(86vw,420px)] sm:w-[440px] lg:w-full lg:max-w-[520px]">
          <StickerBurst
            className="pointer-events-none absolute right-[12%] top-[2%] z-10 h-10 w-10 sm:h-12 sm:w-12"
            tone="neon"
          />
          <StickerBurst
            className="pointer-events-none absolute left-[10%] top-[30%] z-10 h-6 w-6"
            tone="sage"
          />
          {/* Show the top 74% of the square: head to waist. */}
          <div className="relative aspect-[100/74] overflow-hidden">
            <CrewMascot
              character="owl"
              enterFrom="bottom"
              sizes="(min-width: 1024px) 520px, (min-width: 640px) 440px, 86vw"
              className="absolute inset-x-0 top-0"
            />
          </div>
        </div>
      </div>
    </Chapter>
  );
}
