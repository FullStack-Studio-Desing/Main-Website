"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ChartLineUp,
  MagnifyingGlass,
  RocketLaunch,
  type Icon,
} from "@phosphor-icons/react";
import { process, processSection } from "@/data/site-copy";
import { EASE_OUT, reveal, STAGGER } from "@/lib/motion";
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
            className="col-span-2 max-w-[1100px] text-balance font-display text-[44px] uppercase leading-[0.9] tracking-[-0.02em] text-ink sm:col-span-1 sm:text-[64px] lg:text-[88px] xl:text-[104px]"
          >
            {processSection.headline}{" "}
            <span className="text-leaf">{processSection.headlineEmphasis}</span>
          </motion.h2>
          <motion.p
            {...reveal(reduce, STAGGER)}
            className="mt-6 max-w-[720px] self-start text-pretty pb-10 text-xl font-medium leading-snug text-ink sm:col-start-1 sm:pb-14 sm:text-2xl lg:mt-8 lg:pb-20 lg:text-[30px]"
          >
            {processSection.intro}
          </motion.p>
          <CrewMascot
            character="otter"
            crop="waist"
            blend
            enterFrom="bottom"
            alt=""
            sizes="(min-width: 1280px) 480px, (min-width: 1024px) 420px, (min-width: 640px) 290px, 170px"
            className="w-[120px] shrink-0 self-end sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:w-[200px] lg:w-[300px] xl:w-[340px]"
          />
        </div>

        <Timeline />
      </div>
    </section>
  );
}

type StepVisual = (props: { on: boolean; reduce: boolean | null }) => React.JSX.Element;

function transition(reduce: boolean | null, delay = 0, duration = 0.8) {
  return reduce ? { duration: 0 } : { duration, delay, ease: EASE_OUT };
}

/** Week 1: the leaks we flag. */
const AuditVisual: StepVisual = ({ on, reduce }) => {
  const leaks = [
    { label: "Slow pages", tone: "bg-status-bad" },
    { label: "Ad spend wasted", tone: "bg-status-warn" },
    { label: "No follow-up", tone: "bg-status-bad" },
  ];
  return (
    <ul className="space-y-2">
      {leaks.map((l, i) => (
        <motion.li
          key={l.label}
          className="flex items-center justify-between rounded-xl bg-paper px-3.5 py-2.5 text-sm font-medium text-ink"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: on ? 1 : 0, x: on ? 0 : -12 }}
          transition={transition(reduce, 0.3 + i * 0.18, 0.5)}
        >
          <span className="flex items-center gap-2.5">
            <span className={`h-2 w-2 rounded-full ${l.tone}`} />
            {l.label}
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-soft">Leak</span>
        </motion.li>
      ))}
    </ul>
  );
};

/** Month 1: everything goes live. */
const LaunchVisual: StepVisual = ({ on, reduce }) => {
  const parts = ["Site", "Campaigns", "Tracking"];
  return (
    <div>
      <div className="h-2.5 overflow-hidden rounded-full bg-paper">
        <motion.div
          className="h-full origin-left rounded-full bg-neon"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: on ? 1 : 0 }}
          transition={transition(reduce, 0.3, 1.4)}
        />
      </div>
      <ul className="mt-4 flex flex-wrap gap-2">
        {parts.map((part, i) => (
          <motion.li
            key={part}
            className="flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-sm font-semibold text-ink"
            initial={{ opacity: 0.35 }}
            animate={{ opacity: on ? 1 : 0.35 }}
            transition={transition(reduce, 0.6 + i * 0.35, 0.4)}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-leaf" />
            {part} live
          </motion.li>
        ))}
      </ul>
    </div>
  );
};

/** Ongoing: weekly results climb. */
const GrowVisual: StepVisual = ({ on, reduce }) => {
  const bars = [28, 36, 34, 48, 56, 68, 82, 100];
  return (
    <div>
      <div className="flex h-[76px] items-end gap-1.5">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            className={`flex-1 origin-bottom rounded-t-md ${i === bars.length - 1 ? "bg-neon" : "bg-mint"}`}
            style={{ height: `${h}%` }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: on ? 1 : 0 }}
            transition={transition(reduce, 0.3 + i * 0.07, 0.6)}
          />
        ))}
      </div>
      <p className="mt-3 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.1em] text-soft">
        <span>Week 1</span>
        <span className="text-leaf">Every week</span>
      </p>
    </div>
  );
};

const stepVisuals: Record<(typeof process)[number]["icon"], StepVisual> = {
  audit: AuditVisual,
  launch: LaunchVisual,
  grow: GrowVisual,
};

/**
 * Three stops on one track: Week 1, Month 1, Ongoing. The track draws in as
 * it scrolls into view (horizontal from lg, vertical down the left on
 * smaller screens) and each card's mini visual plays once.
 */
function Timeline() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const on = inView || !!reduce;

  return (
    <ol ref={ref} className="relative grid list-none gap-6 border-t border-rule pt-10 lg:grid-cols-3 lg:gap-6 lg:pt-12">
      {/* Horizontal track from lg; below lg each step draws its own segment down to the next node. */}
      <span aria-hidden className="absolute left-[24px] right-[calc(33.333%-24px)] top-[71px] hidden h-[2px] bg-rule lg:block" />
      <motion.span
        aria-hidden
        className="absolute left-[24px] right-[calc(33.333%-24px)] top-[71px] hidden h-[2px] origin-left bg-leaf lg:block"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: on ? 1 : 0 }}
        transition={transition(reduce, 0.1, 1.6)}
      />

      {process.map((step, i) => {
        const Glyph = stepIcons[step.icon];
        const Visual = stepVisuals[step.icon];
        return (
          <motion.li
            key={step.title}
            {...reveal(reduce, i * STAGGER * 3, { y: 20, amount: 0.2 })}
            className="relative grid grid-cols-[48px_minmax(0,1fr)] gap-x-4 lg:flex lg:flex-col"
          >
            {i < process.length - 1 && (
              <>
                <span aria-hidden className="absolute -bottom-6 left-[23px] top-12 w-[2px] bg-rule lg:hidden" />
                <motion.span
                  aria-hidden
                  className="absolute -bottom-6 left-[23px] top-12 w-[2px] origin-top bg-leaf lg:hidden"
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: on ? 1 : 0 }}
                  transition={transition(reduce, 0.3 + i * 0.5, 0.6)}
                />
              </>
            )}
            <div className="flex items-start gap-3 self-start pt-5 lg:h-12 lg:items-center lg:pt-0">
              <motion.span
                className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-neon text-forest ring-[6px] ring-paper"
                initial={{ scale: 0.6 }}
                animate={{ scale: on ? 1 : 0.6 }}
                transition={transition(reduce, 0.2 + i * 0.5, 0.5)}
              >
                <Glyph size={22} weight="duotone" aria-hidden />
              </motion.span>
              <span className="hidden rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink ring-1 ring-rule lg:inline-flex">
                {step.timing}
              </span>
            </div>

            <div className="group relative overflow-hidden flex flex-col rounded-[24px] bg-white p-6 ring-1 ring-rule transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(18,35,20,0.35)] sm:p-7 lg:mt-6 lg:flex-1">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
              />
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-[36px] uppercase leading-[0.95] tracking-[-0.01em] text-ink sm:text-[40px]">
                  {step.title}
                </h3>
                <span className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink lg:hidden">
                  {step.timing}
                </span>
                <span className="hidden shrink-0 font-mono text-sm tracking-[0.08em] text-soft lg:inline">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-3 text-pretty text-base leading-snug text-body sm:text-lg">{step.description}</p>
              <div aria-hidden className="mt-6 flex flex-1 flex-col justify-end">
                <Visual on={on} reduce={reduce} />
              </div>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
