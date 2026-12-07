"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChartBar, Storefront, UsersThree, type Icon } from "@phosphor-icons/react";
import { audience } from "@/data/site-copy";
import { reveal, STAGGER } from "@/lib/motion";

const fitIcons: Record<(typeof audience.fits)[number]["icon"], Icon> = {
  business: Storefront,
  team: UsersThree,
  report: ChartBar,
};

export function Audience() {
  const reduce = useReducedMotion();

  return (
    <section className="border-t border-rule bg-white py-24 lg:py-32" aria-labelledby="audience-heading">
      <div className="mx-auto max-w-[1536px] px-6 sm:px-10">
        <motion.div {...reveal(reduce)} className="max-w-[720px]">
          <h2
            id="audience-heading"
            className="text-balance font-display text-[36px] uppercase leading-[0.95] tracking-[-0.0143em] text-ink sm:text-[48px] lg:text-[56px] lg:leading-[48px]"
          >
            {audience.headline}{" "}
            <span className="text-leaf">{audience.headlineEmphasis}</span>
          </h2>
          <p className="mt-6 max-w-[560px] text-pretty text-lg font-medium leading-snug text-ink sm:text-xl">
            {audience.intro}
          </p>
        </motion.div>

        <ul className="mt-14 grid grid-cols-1 border-t border-rule lg:mt-20 lg:grid-cols-3">
          {audience.fits.map((item, i) => {
            const Glyph = fitIcons[item.icon];
            return (
              <motion.li
                key={item.title}
                {...reveal(reduce, i * STAGGER * 2, { y: 20, amount: 0.3 })}
                className="group border-b border-rule py-9 lg:border-b-0 lg:border-r lg:px-8 lg:py-12 lg:first:pl-0 lg:last:border-r-0 lg:last:pr-0"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-paper ring-1 ring-rule transition-transform duration-300 group-hover:scale-[1.04]">
                    <Glyph size={24} weight="duotone" className="text-leaf" aria-hidden />
                  </span>
                  <span className="inline-flex items-center rounded-full bg-neon px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-forest">
                    {item.label}
                  </span>
                </div>

                <h3 className="mt-6 font-display text-[32px] uppercase leading-[0.95] tracking-[-0.01em] text-ink sm:text-[40px] lg:text-[44px]">
                  {item.title}
                </h3>

                <p className="mt-3 max-w-[360px] text-pretty text-lg leading-snug text-body">
                  {item.detail}
                </p>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
