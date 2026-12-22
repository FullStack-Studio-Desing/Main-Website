"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check } from "@phosphor-icons/react";
import { btnInverse, btnPrimary } from "@/components/buttons";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { GlowBlob } from "@/components/brand/GlowBlob";
import { GridTexture } from "@/components/brand/GridTexture";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { pricingHero as copy } from "@/data/pricing-page";
import { plans } from "@/data/site-copy";
import { enter } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Plan = (typeof plans)[number];

function PlanCard({ plan }: { plan: Plan }) {
  const dark = plan.highlighted;
  return (
    <div
      className={cn(
        "relative z-10 flex h-full flex-col rounded-[28px] p-7 sm:p-9",
        dark
          ? "bg-forest text-white shadow-[0_30px_80px_-30px_rgba(18,35,20,0.6)]"
          : "bg-paper text-ink",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-[-0.0125em]">{plan.name}</h2>
        {dark && (
          <span className="shrink-0 rounded-action bg-neon px-3 py-1 text-sm font-semibold text-ink">
            Most popular
          </span>
        )}
      </div>
      <p className="mt-6 flex items-baseline gap-1.5">
        <span className="font-display text-[64px] leading-none tracking-[-0.02em] lg:text-[60px] xl:text-[72px]">
          {plan.price}
        </span>
        <span className={cn("text-lg font-medium", dark ? "text-white/70" : "text-body")}>
          {plan.period}
        </span>
      </p>
      <p className={cn("mt-4 text-lg leading-snug", dark ? "text-white/80" : "text-body")}>
        {plan.tagline}
      </p>
      <ul className="mt-7 flex flex-1 flex-col gap-3.5">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-base font-medium leading-snug">
            <span
              className={cn(
                "mt-px inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                dark ? "bg-neon text-ink" : "bg-ink text-white",
              )}
              aria-hidden
            >
              <Check size={12} weight="bold" />
            </span>
            {feature}
          </li>
        ))}
      </ul>
      <Link
        href="/contact"
        aria-label={`Get started with ${plan.name}`}
        className={cn("group/btn mt-9 h-14 w-full", dark ? btnPrimary : btnInverse)}
      >
        Get started
        <ArrowRight
          size={18}
          weight="bold"
          aria-hidden
          className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
        />
      </Link>
    </div>
  );
}

/** White hero with the monthly plans in it. The fox stands behind the popular plan. */
export function PricingHero() {
  const reduce = useReducedMotion();

  return (
    <section data-hero className="relative overflow-hidden bg-white pb-20 pt-28 sm:pt-36 lg:pb-28 lg:pt-40">
      <GridTexture tone="light" />
      <div className="relative mx-auto max-w-[1280px] px-6 sm:px-10">
        <div className="flex flex-col items-center text-center">
          <DisplayHeading
            as="h1"
            entrance="enter"
            className="text-[14.5vw] leading-[0.88] tracking-[-0.03em] text-forest sm:text-[84px] lg:text-[112px]"
            emphasis={<span className="block">{copy.emphasis}</span>}
          >
            <span className="block">{copy.headline}</span>
          </DisplayHeading>
          <motion.p
            {...enter(reduce, 0.08)}
            className="mt-6 max-w-[36rem] text-balance text-lg font-medium leading-snug text-body sm:text-2xl"
          >
            {copy.sub}
          </motion.p>
          <motion.nav
            {...enter(reduce, 0.14)}
            aria-label="Ways to pay"
            className="mt-8 grid w-full grid-cols-2 gap-1 rounded-action bg-paper p-1.5 ring-1 ring-rule sm:w-auto"
          >
            {copy.tabs.map((tab, i) => (
              <a
                key={tab.href}
                href={tab.href}
                className={cn(
                  "inline-flex h-12 items-center justify-center whitespace-nowrap rounded-action px-3 text-[15px] font-semibold outline-none transition-colors duration-200 focus-visible:ring-4 focus-visible:ring-neon sm:px-7 sm:text-base",
                  i === 0 ? "bg-ink text-white hover:bg-moss" : "text-ink hover:bg-white",
                )}
              >
                {tab.label}
              </a>
            ))}
          </motion.nav>
        </div>

        <div id="plans" className="mt-12 grid scroll-mt-28 grid-cols-1 gap-6 lg:mt-4 lg:grid-cols-3 lg:items-end">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.id}
              id={plan.id}
              {...enter(reduce, 0.2 + i * 0.06, { y: 28 })}
              className={cn("relative scroll-mt-28", plan.highlighted && "pt-[116px]")}
            >
              {plan.highlighted && (
                <>
                  <GlowBlob color="bg-neon/30" className="top-32" />
                  <CrewMascot
                    character="fox"
                    crop="bust"
                    float
                    enterFrom="bottom"
                    onMount
                    delay={0.45}
                    priority
                    alt=""
                    sizes="342px"
                    className="absolute left-1/2 top-0 z-0 -ml-[95px] w-[190px] mix-blend-multiply"
                  />
                </>
              )}
              <PlanCard plan={plan} />
            </motion.div>
          ))}
        </div>
        <p className="mt-10 text-center text-lg font-medium text-body">{copy.note}</p>
      </div>
    </section>
  );
}
