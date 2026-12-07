"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, SquaresFour } from "@phosphor-icons/react";
import { Chapter } from "@/components/brand/Chapter";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { StickerBurst } from "@/components/graphics/BrandStickers";
import { btnPrimary } from "@/components/buttons";
import { services } from "@/data/site-copy";
import { servicesGrid as copy } from "@/data/services-index";
import { reveal } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ServiceCardList } from "./ServiceCard";

/** Forest tile that closes the grid: 7 services plus this make the rows even. */
function StackTile() {
  const t = copy.tile;
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] bg-forest p-6 text-white sm:p-7 lg:p-9">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 70% at 85% 10%, rgba(104,239,63,0.2) 0%, transparent 60%)",
        }}
      />
      <StickerBurst
        className="pointer-events-none absolute right-6 top-6 h-9 w-9 sm:right-7 sm:top-7"
        tone="neon"
      />
      <div className="relative">
        <p className="font-display text-[40px] uppercase leading-[0.9] tracking-[-0.02em] sm:text-[44px] lg:text-[56px]">
          <span className="block">{t.headline}</span>
          <span className="block text-neon">{t.emphasis}</span>
        </p>
        <p className="mt-4 max-w-[26rem] text-lg font-medium leading-snug text-white/75">
          {t.line}
        </p>
      </div>
      <Link
        href={t.cta.href}
        className={cn(btnPrimary, "group/btn relative mt-8 h-14 w-full px-7 sm:w-auto sm:self-start")}
      >
        {t.cta.label}
        <ArrowRight
          size={20}
          weight="bold"
          aria-hidden
          className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
        />
      </Link>
    </div>
  );
}

/** Paper chapter: one card per service, plus the stack tile. */
export function CapabilityGrid() {
  const reduce = useReducedMotion();

  return (
    <Chapter tone="paper" grid width="wide" id="capabilities">
      <div className="max-w-[960px]">
        <Eyebrow icon={<SquaresFour size={20} weight="duotone" className="text-leaf" aria-hidden />}>
          {copy.eyebrow}
        </Eyebrow>
        <DisplayHeading emphasis={copy.emphasis} delay={0.05} className="mt-6">
          {copy.headline}
        </DisplayHeading>
        <motion.p
          {...reveal(reduce, 0.08)}
          className="mt-5 max-w-[34rem] text-xl leading-snug text-body sm:text-2xl"
        >
          {copy.intro}
        </motion.p>
      </div>

      <ServiceCardList
        items={services}
        extra={<StackTile />}
        hint="Swipe for all seven"
        className="mt-10 sm:mt-12 lg:mt-16"
      />
    </Chapter>
  );
}
