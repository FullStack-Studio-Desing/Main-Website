"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ChartBar,
  FirstAidKit,
  HardHat,
  Megaphone,
  Storefront,
  UsersThree,
  type Icon,
} from "@phosphor-icons/react";
import { audience } from "@/data/site-copy";
import { EASE_OUT, reveal, STAGGER } from "@/lib/motion";
import { crewIds } from "@/data/crew";
import { CrewMascot } from "@/components/graphics/CrewMascot";

const fitIcons: Record<(typeof audience.fits)[number]["icon"], Icon> = {
  business: Storefront,
  team: UsersThree,
  report: ChartBar,
};

export function Audience() {
  const reduce = useReducedMotion();

  return (
    <section className="bg-paper py-24 lg:py-32" aria-labelledby="audience-heading">
      <div className="mx-auto max-w-[1536px] px-6 sm:px-10">
        {/* Same header as Process: intro beside the mascot on phone, mascot
            beside the whole header from sm, standing on the list's top rule. */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 sm:gap-x-10">
          <motion.h2
            {...reveal(reduce)}
            id="audience-heading"
            className="col-span-2 max-w-[1100px] text-balance font-display text-[44px] uppercase leading-[0.9] tracking-[-0.02em] text-ink sm:col-span-1 sm:text-[64px] lg:text-[88px] xl:text-[104px]"
          >
            {audience.headline}{" "}
            <span className="text-leaf">{audience.headlineEmphasis}</span>
          </motion.h2>
          <motion.p
            {...reveal(reduce, STAGGER)}
            className="mt-6 max-w-[720px] self-start text-pretty pb-10 text-xl font-medium leading-snug text-ink sm:col-start-1 sm:pb-14 sm:text-2xl lg:mt-8 lg:pb-20 lg:text-[30px]"
          >
            {audience.intro}
          </motion.p>
          <CrewMascot
            character="fox"
            pose="fox-laptop"
            crop="waist"
            blend
            enterFrom="bottom"
            alt=""
            sizes="(min-width: 1280px) 480px, (min-width: 1024px) 420px, (min-width: 640px) 290px, 170px"
            className="w-[120px] shrink-0 self-end sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:w-[200px] lg:w-[300px] xl:w-[340px]"
          />
        </div>

        <FitCards />
      </div>
    </section>
  );
}

type FitVisual = (props: { on: boolean; reduce: boolean | null }) => React.JSX.Element;

function transition(reduce: boolean | null, delay = 0, duration = 0.6) {
  return reduce ? { duration: 0 } : { duration, delay, ease: EASE_OUT };
}

/** The kinds of business we work with. */
const BusinessVisual: FitVisual = ({ on, reduce }) => {
  const kinds: [Icon, string][] = [
    [HardHat, "Contractors"],
    [FirstAidKit, "Clinics"],
    [Megaphone, "Agencies"],
    [Storefront, "Local brands"],
  ];
  return (
    <ul className="grid grid-cols-2 gap-2">
      {kinds.map(([Glyph, label], i) => (
        <motion.li
          key={label}
          className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2.5 text-sm font-semibold text-ink"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.9 }}
          transition={transition(reduce, 0.25 + i * 0.12, 0.45)}
        >
          <Glyph size={18} weight="duotone" className="shrink-0 text-leaf" aria-hidden />
          {label}
        </motion.li>
      ))}
    </ul>
  );
};

/** Four specialists, one team: the crew slides together. */
const TeamVisual: FitVisual = ({ on, reduce }) => {
  const parts = ["Site", "Marketing", "Sales", "Automation"];
  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex shrink-0">
        {crewIds.map((id, i) => (
          <motion.span
            key={id}
            className="relative block h-12 w-12 rounded-full bg-white ring-2 ring-white [&:not(:first-child)]:-ml-3"
            style={{ zIndex: crewIds.length - i }}
            initial={{ x: i * 14 }}
            animate={{ x: on ? 0 : i * 14 }}
            transition={transition(reduce, 0.2, 0.8)}
          >
            <CrewMascot character={id} crop="bust" alt="" sizes="96px" className="h-12 w-12 rounded-full ring-1 ring-rule" />
          </motion.span>
        ))}
      </div>
      <motion.ul
        className="flex flex-wrap gap-1.5"
        initial={{ opacity: 0 }}
        animate={{ opacity: on ? 1 : 0 }}
        transition={transition(reduce, 0.7, 0.5)}
      >
        {parts.map((part) => (
          <li key={part} className="rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-ink">
            {part}
          </li>
        ))}
      </motion.ul>
    </div>
  );
};

/** The Monday report: a metric with a rising line. */
const ProofVisual: FitVisual = ({ on, reduce }) => (
  <div className="rounded-2xl bg-paper p-4">
    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.12em] text-soft">
      <span>Qualified leads</span>
      <span className="rounded-full bg-white px-2.5 py-1 text-ink ring-1 ring-rule">Every Monday</span>
    </div>
    <div className="mt-3 flex items-end justify-between gap-4">
      <p className="flex items-center gap-2">
        <span className="font-display text-[34px] leading-none text-ink">42</span>
        <motion.span
          className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-xs font-bold text-[#15803D]"
          initial={{ opacity: 0 }}
          animate={{ opacity: on ? 1 : 0 }}
          transition={transition(reduce, 1, 0.4)}
        >
          +18%
        </motion.span>
      </p>
      <svg viewBox="0 0 120 40" className="h-10 w-28 overflow-visible">
        <motion.path
          d="M2,34 C20,32 30,28 44,26 S70,18 86,14 S108,6 118,4"
          fill="none"
          stroke="#26a200"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: on ? 1 : 0 }}
          transition={transition(reduce, 0.3, 1)}
        />
      </svg>
    </div>
  </div>
);

const fitVisuals: Record<(typeof audience.fits)[number]["icon"], FitVisual> = {
  business: BusinessVisual,
  team: TeamVisual,
  report: ProofVisual,
};

/** Three white cards, same language as the Process timeline cards. */
function FitCards() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLUListElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const on = inView || !!reduce;

  return (
    <ul ref={ref} className="grid list-none gap-5 border-t border-rule pt-10 lg:grid-cols-3 lg:gap-6 lg:pt-12">
      {audience.fits.map((item, i) => {
        const Glyph = fitIcons[item.icon];
        const Visual = fitVisuals[item.icon];
        return (
          <motion.li
            key={item.title}
            {...reveal(reduce, i * STAGGER * 3, { y: 20, amount: 0.2 })}
            className="group relative flex flex-col overflow-hidden rounded-[24px] bg-white p-6 ring-1 ring-rule transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(18,35,20,0.35)] sm:p-7"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
            />
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neon text-forest">
                <Glyph size={22} weight="duotone" aria-hidden />
              </span>
              <span className="rounded-full bg-paper px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                {item.label}
              </span>
            </div>
            <h3 className="mt-5 text-balance font-display text-[32px] uppercase leading-[0.95] tracking-[-0.01em] text-ink sm:text-[36px] xl:text-[40px]">
              {item.title}
            </h3>
            <p className="mt-3 text-pretty text-base leading-snug text-body sm:text-lg">{item.detail}</p>
            <div aria-hidden className="mt-6 flex flex-1 flex-col justify-end">
              <Visual on={on} reduce={reduce} />
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}
