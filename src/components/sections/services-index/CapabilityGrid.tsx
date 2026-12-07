"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { Chapter } from "@/components/brand/Chapter";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { StickerBurst } from "@/components/graphics/BrandStickers";
import { serviceIcons } from "@/components/graphics/serviceIcons";
import { btnPrimary } from "@/components/buttons";
import { services } from "@/data/site-copy";
import { serviceCrew } from "@/data/service-crew";
import { serviceOneLiners, servicesGrid as copy } from "@/data/services-index";
import { DUR, EASE_OUT, STAGGER, reveal } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { CrewBusts, mascotIds } from "./CrewBusts";

type Service = (typeof services)[number];

const item = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE_OUT } },
};

/** Neon rule that grows down the left edge on hover (homepage rows). */
function HoverRule() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-6 left-0 w-[3px] origin-top scale-y-0 rounded-full bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
    />
  );
}

function ServiceCard({ service }: { service: Service }) {
  const sc = serviceCrew[service.slug];
  const ids = mascotIds(sc.mascot);
  const solo = ids.length === 1;
  const Glyph = serviceIcons[service.icon];

  return (
    <Link
      href={`/services/${service.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-white p-6 ring-1 ring-rule transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(18,35,20,0.28)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon active:translate-y-0 sm:p-7"
    >
      <HoverRule />

      <div className="flex items-start justify-between gap-4">
        <CrewBusts
          ids={ids}
          size={solo ? "w-[88px] sm:w-24" : "w-14 sm:w-16 lg:w-14 xl:w-16"}
          overlap="-ml-4"
          ring={solo ? sc.accent : "#ffffff"}
          sizes={solo ? "176px" : "116px"}
          className={solo ? "p-[3px]" : "py-[19px] pl-[3px] lg:py-[23px] xl:py-[19px]"}
        />
        <span
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-rule transition-transform duration-200 group-hover:scale-[1.04]"
          style={{ color: sc.accent, backgroundColor: `color-mix(in srgb, ${sc.accent} 10%, white)` }}
        >
          <Glyph size={22} weight="duotone" aria-hidden />
        </span>
      </div>

      <p className="mt-6 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-body sm:text-sm">
        <span
          aria-hidden
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: sc.accent }}
        />
        {service.category}
      </p>
      <h3 className="mt-2 font-display text-[30px] uppercase leading-[0.95] tracking-[-0.01em] text-ink transition-colors duration-200 group-hover:text-moss sm:text-[32px] xl:text-[36px]">
        {service.shortLabel}
      </h3>
      <p className="mb-6 mt-3 text-base font-medium leading-snug text-body sm:text-[17px]">
        {serviceOneLiners[service.slug]}
      </p>

      <div className="mt-auto flex items-center justify-between gap-4 border-t border-rule pt-5">
        <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2">
          {sc.logos.length > 0 ? (
            sc.logos.map((l) => (
              <Image
                key={l.name}
                src={l.src}
                alt={l.name}
                width={l.width}
                height={l.height}
                className="w-auto"
                style={{ height: Math.round(l.displayHeight * 0.82) }}
                unoptimized
              />
            ))
          ) : (
            <span className="text-sm font-medium text-soft">Built in-house</span>
          )}
        </div>
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-colors duration-200 group-hover:bg-neon group-hover:text-ink">
          <ArrowUpRight
            size={20}
            weight="bold"
            aria-hidden
            className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </span>
      </div>
      <span className="sr-only">Explore {service.shortLabel}</span>
    </Link>
  );
}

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
        <DisplayHeading emphasis={copy.emphasis}>{copy.headline}</DisplayHeading>
        <motion.p
          {...reveal(reduce, 0.08)}
          className="mt-5 max-w-[34rem] text-xl leading-snug text-body sm:text-2xl"
        >
          {copy.intro}
        </motion.p>
      </div>

      {/*
        Phones: a swipe row with the next card peeking. From sm: a grid where
        the stack tile fills the last row. Children stagger off the list's own
        in-view trigger, so cards scrolled sideways still come in.
      */}
      <motion.ul
        initial={reduce ? false : "hidden"}
        whileInView="shown"
        viewport={{ once: true, amount: 0.15 }}
        transition={{ staggerChildren: STAGGER * 1.4 }}
        className="-mx-6 mt-10 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] sm:mx-0 sm:mt-12 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:mt-16 lg:grid-cols-3 lg:gap-6 [&::-webkit-scrollbar]:hidden"
      >
        {services.map((s) => (
          <motion.li
            key={s.slug}
            variants={item}
            className="w-[82vw] max-w-[360px] shrink-0 snap-center sm:w-auto sm:max-w-none"
          >
            <ServiceCard service={s} />
          </motion.li>
        ))}
        <motion.li
          variants={item}
          className="w-[82vw] max-w-[360px] shrink-0 snap-center sm:w-auto sm:max-w-none lg:col-span-2"
        >
          <StackTile />
        </motion.li>
      </motion.ul>
      <p
        aria-hidden
        className="mt-5 flex items-center justify-center gap-2 text-sm font-medium uppercase tracking-[0.14em] text-soft sm:hidden"
      >
        Swipe for all seven
        <ArrowRight size={16} weight="bold" />
      </p>
    </Chapter>
  );
}
