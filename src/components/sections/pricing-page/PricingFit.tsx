"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUp, Check } from "@phosphor-icons/react";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { pricingFit as copy } from "@/data/pricing-page";
import { reveal, STAGGER } from "@/lib/motion";

const mascots = ["panda", "otter"] as const;

/** White chapter that helps a visitor choose between a plan and a project. */
export function PricingFit() {
  const reduce = useReducedMotion();

  return (
    <section className="bg-white py-20 lg:py-28">
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10">
        <DisplayHeading emphasis={copy.emphasis} className="text-center text-[44px] sm:text-[64px] lg:text-[84px]">
          {copy.headline}
        </DisplayHeading>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:mt-14">
          {copy.options.map((option, i) => (
            <motion.div
              key={option.title}
              {...reveal(reduce, i * STAGGER * 2)}
              className="relative flex flex-col overflow-hidden rounded-[28px] bg-paper p-7 sm:p-10"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-[36px] uppercase leading-[0.95] text-ink sm:text-[44px]">
                    {option.title}
                  </h3>
                  <p className="mt-3 text-xl font-medium leading-snug text-body">{option.line}</p>
                </div>
                <CrewMascot
                  character={mascots[i]}
                  crop="bust"
                  alt=""
                  sizes="230px"
                  className="w-[92px] shrink-0 rounded-full bg-white sm:w-[128px]"
                />
              </div>
              <ul className="mt-7 flex flex-1 flex-col gap-4">
                {option.points.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-lg leading-snug text-ink">
                    <Check size={20} weight="bold" className="mt-0.5 shrink-0 text-leaf" aria-hidden />
                    {point}
                  </li>
                ))}
              </ul>
              <a
                href={option.cta.href}
                className="mt-8 inline-flex items-center gap-2 self-start rounded text-lg font-semibold text-ink underline decoration-neon decoration-2 underline-offset-[6px] outline-none hover:decoration-ink focus-visible:ring-4 focus-visible:ring-neon"
              >
                {option.cta.label}
                <ArrowUp size={18} weight="bold" aria-hidden />
              </a>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
