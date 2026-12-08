"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { serviceIcons } from "@/components/graphics/serviceIcons";
import type { Service } from "@/data/site-copy";
import { serviceCrew } from "@/data/service-crew";
import { serviceOneLiners } from "@/data/services-index";
import { DUR, EASE_OUT, STAGGER } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { CrewBusts, mascotIds } from "./CrewBusts";
import { ServiceChips } from "./ServiceChips";
import { onLight } from "@/components/sections/service-detail/shared";

/**
 * The one service card, used by the /services grid and the "other services"
 * row on every detail page: crew busts, category dot, display name, one line,
 * platform logos and an arrow that turns neon on hover.
 */
export function ServiceCard({ service }: { service: Service }) {
  const sc = serviceCrew[service.slug];
  const ids = mascotIds(sc.mascot);
  const solo = ids.length === 1;
  const Glyph = serviceIcons[service.icon];

  return (
    <Link
      href={`/services/${service.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-white p-6 ring-1 ring-rule transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(18,35,20,0.28)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon active:translate-y-0 sm:p-7"
    >
      {/* Neon rule that grows down the left edge on hover (homepage rows). */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-6 left-0 w-[3px] origin-top scale-y-0 rounded-full bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
      />

      <div className="flex items-start justify-between gap-4">
        <CrewBusts
          ids={ids}
          size={solo ? "w-[88px] sm:w-24" : "w-14 sm:w-16 lg:w-14 xl:w-16"}
          overlap="-ml-4"
          ring={solo ? sc.accent : "#E4EADB"}
          sizes={solo ? "176px" : "116px"}
          className={cn(
            "transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5",
            solo ? "p-[3px]" : "py-[19px] pl-[3px] lg:py-[23px] xl:py-[19px]",
          )}
        />
        <span
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-rule transition-transform duration-200 group-hover:scale-[1.04]"
          style={{ color: onLight(sc.accent), backgroundColor: `color-mix(in srgb, ${sc.accent} 10%, white)` }}
        >
          <Glyph size={22} weight="duotone" aria-hidden />
        </span>
      </div>

      <p className="mt-6 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-body sm:text-sm">
        <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: sc.accent }} />
        {service.category}
      </p>
      <h3 className="mt-2 font-display text-[30px] uppercase leading-[0.95] tracking-[-0.01em] text-ink transition-colors duration-200 group-hover:text-moss sm:text-[32px] xl:text-[36px]">
        {service.shortLabel}
      </h3>
      <p className="mb-6 mt-3 text-base font-medium leading-snug text-body [text-wrap:pretty] sm:text-[17px]">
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
            <ServiceChips slug={service.slug} accent={onLight(sc.accent)} />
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
    </Link>
  );
}

const item = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE_OUT } },
};

/** Reduced motion: same hidden start (hydration), then straight to shown. */
const itemInstant = {
  hidden: item.hidden,
  shown: { opacity: 1, y: 0, transition: { duration: 0 } },
};

/**
 * Phones: a swipe row with the next card peeking, plus a hint. From sm: a
 * 2-column grid, 3 columns from lg. Children stagger off the list's own
 * in-view trigger, so cards scrolled sideways still come in.
 */
export function ServiceCardList({
  items,
  extra,
  hint,
  className,
}: {
  items: readonly Service[];
  /** An extra tile after the cards (spans 2 columns from lg). */
  extra?: ReactNode;
  /** Phone-only swipe hint under the row. */
  hint: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const variants = reduce ? itemInstant : item;
  const cell = "w-[82vw] max-w-[360px] shrink-0 snap-center sm:w-auto sm:max-w-none";

  return (
    <>
      <motion.ul
        initial="hidden"
        {...(reduce
          ? { animate: "shown" }
          : { whileInView: "shown", viewport: { once: true, amount: 0.15 } })}
        transition={{ staggerChildren: reduce ? 0 : STAGGER * 1.4 }}
        className={cn(
          "-mx-6 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto overflow-y-hidden overscroll-x-contain px-6 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-6 [&::-webkit-scrollbar]:hidden",
          className,
        )}
      >
        {items.map((s) => (
          <motion.li key={s.slug} variants={variants} className={cell}>
            <ServiceCard service={s} />
          </motion.li>
        ))}
        {extra && (
          <motion.li variants={variants} className={cn(cell, "lg:col-span-2")}>
            {extra}
          </motion.li>
        )}
      </motion.ul>
      <p
        aria-hidden
        className="mt-5 flex items-center justify-center gap-2 text-sm font-medium uppercase tracking-[0.14em] text-soft sm:hidden"
      >
        {hint}
        <ArrowRight size={16} weight="bold" />
      </p>
    </>
  );
}
