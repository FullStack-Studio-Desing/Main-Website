"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Package } from "@phosphor-icons/react";
import type { ServicePage } from "@/data/service-pages";
import type { ServiceCrew } from "@/data/service-crew";
import { STAGGER, reveal } from "@/lib/motion";
import { StickerBurst, StickerPill } from "@/components/graphics/BrandStickers";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { ServiceAvatar, onLight, pointIcons, tint } from "./shared";

/** "What you get": four names with big duotone icon tiles, plus a crew portrait. */
export function ServicePoints({ page, crew }: { page: ServicePage; crew: ServiceCrew }) {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-24 lg:pb-24 lg:pt-32">
      <div className="relative mx-auto max-w-[1280px] px-6 sm:px-10">
        <div className="flex items-end justify-between gap-6">
          <div className="min-w-0">
            <Eyebrow
              icon={<Package size={20} weight="duotone" style={{ color: onLight(crew.accent) }} aria-hidden />}
            >
              Included
            </Eyebrow>
            <DisplayHeading emphasis="get" accent={onLight(crew.accent)} delay={0.05} className="mt-6">
              What you
            </DisplayHeading>
          </div>

          {/* Crew portrait with a sticker, the "who does the work" beat. */}
          <motion.div {...reveal(reduce, 0.1, { x: 24, y: 0 })} className="relative shrink-0">
            <ServiceAvatar mascot={crew.mascot} px={240} className="w-28 sm:w-44 lg:w-60" />
            <StickerBurst
              tone="neon"
              className="absolute -left-3 -top-2 z-10 h-8 w-8 sm:-left-4 sm:h-11 sm:w-11"
            />
            <div className="absolute -bottom-3 left-1/2 z-10 hidden -translate-x-1/2 sm:block">
              <StickerPill tone="forest" className="whitespace-nowrap">
                One monthly plan
              </StickerPill>
            </div>
          </motion.div>
        </div>

        {/* Two wide rows of icon-beside-label tiles on landscape tablets, four
            stacked tiles from xl. */}
        <ul className="mt-12 grid gap-4 sm:mt-16 sm:grid-cols-2 xl:grid-cols-4">
          {page.points.map((point, i) => {
            const Glyph = pointIcons[point.icon];
            return (
              <motion.li
                key={point.label}
                {...reveal(reduce, 0.1 + i * STAGGER * 2)}
                className="group relative flex items-center gap-5 overflow-hidden rounded-[28px] bg-paper p-6 ring-1 ring-rule sm:flex-col sm:items-start sm:gap-10 sm:p-8 lg:flex-row lg:items-center lg:gap-7 xl:flex-col xl:items-start xl:gap-10"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
                />
                <span
                  className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-[1.04] sm:h-16 sm:w-16"
                  style={{ backgroundColor: tint(crew.accent, 14), color: onLight(crew.accent) }}
                  aria-hidden
                >
                  <Glyph size={32} weight="duotone" />
                </span>
                <span className="font-display text-[26px] uppercase leading-[0.95] tracking-[-0.01em] text-ink sm:text-[30px] lg:text-[34px]">
                  {point.label}
                </span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
