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
import { CrewMascot } from "@/components/graphics/CrewMascot";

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
        {/* Phone: headline full width, then intro beside the mascot. From sm the
            mascot stands beside the whole header, on the list's top rule. */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 sm:gap-x-10">
          <motion.h2
            {...reveal(reduce)}
            id="process-heading"
            className="col-span-2 max-w-[720px] text-balance font-display text-[36px] uppercase leading-[0.95] tracking-[-0.0143em] text-ink sm:col-span-1 sm:text-[48px] lg:text-[56px] lg:leading-[48px]"
          >
            {processSection.headline}{" "}
            <span className="text-leaf">{processSection.headlineEmphasis}</span>
          </motion.h2>
          <motion.p
            {...reveal(reduce, STAGGER)}
            className="mt-6 max-w-[560px] self-start text-pretty pb-10 text-lg font-medium leading-snug text-ink sm:col-start-1 sm:pb-14 sm:text-xl lg:pb-20"
          >
            {processSection.intro}
          </motion.p>
          <CrewMascot
            character="otter"
            crop="waist"
            blend
            enterFrom="bottom"
            alt=""
            sizes="(min-width: 1024px) 400px, (min-width: 640px) 290px, 170px"
            className="w-[120px] shrink-0 self-end sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:w-[200px] lg:w-[280px]"
          />
        </div>

        <ol className="grid grid-cols-1 border-t border-rule lg:grid-cols-3">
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
