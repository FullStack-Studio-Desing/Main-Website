"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ChartLineUp,
  MagnifyingGlass,
  RocketLaunch,
  type Icon,
} from "@phosphor-icons/react";
import { process, processSection } from "@/data/site-copy";
import { reveal, STAGGER } from "@/lib/motion";

const stepIcons: Record<(typeof process)[number]["icon"], Icon> = {
  audit: MagnifyingGlass,
  launch: RocketLaunch,
  grow: ChartLineUp,
};

export function Process() {
  const reduce = useReducedMotion();

  return (
    <section className="bg-paper py-24 lg:py-32" aria-labelledby="process-heading">
      <div className="mx-auto max-w-[1536px] px-6 sm:px-10">
        <motion.div {...reveal(reduce)} className="max-w-[720px]">
          <h2
            id="process-heading"
            className="text-balance font-display text-[36px] uppercase leading-[0.95] tracking-[-0.0143em] text-ink sm:text-[48px] lg:text-[56px] lg:leading-[48px]"
          >
            {processSection.headline}{" "}
            <span className="text-leaf">{processSection.headlineEmphasis}</span>
          </h2>
          <p className="mt-6 max-w-[560px] text-pretty text-lg font-medium leading-snug text-ink sm:text-xl">
            {processSection.intro}
          </p>
        </motion.div>

        <ol className="mt-14 grid grid-cols-1 border-t border-rule lg:mt-20 lg:grid-cols-3">
          {process.map((step, i) => {
            const Glyph = stepIcons[step.icon];
            return (
              <motion.li
                key={step.title}
                {...reveal(reduce, i * STAGGER * 2, { y: 20, amount: 0.3 })}
                className="group relative border-b border-rule py-9 lg:border-b-0 lg:border-r lg:px-8 lg:py-12 lg:first:pl-0 lg:last:border-r-0 lg:last:pr-0"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-rule transition-transform duration-300 group-hover:scale-[1.04]">
                    <Glyph size={24} weight="duotone" className="text-leaf" aria-hidden />
                  </span>
                  <span className="font-mono text-sm font-medium tracking-[0.08em] text-leaf">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-neon px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-forest">
                    {step.timing}
                  </span>
                </div>

                <h3 className="mt-6 font-display text-[40px] uppercase leading-[0.95] tracking-[-0.01em] text-ink sm:text-[44px] lg:text-[48px]">
                  {step.title}
                </h3>

                <p className="mt-3 max-w-[360px] text-pretty text-lg leading-snug text-body">
                  {step.description}
                </p>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
