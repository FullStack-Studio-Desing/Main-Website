"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ChartLineUp,
  Funnel,
  ListChecks,
  UsersThree,
  type Icon,
} from "@phosphor-icons/react";
import { weeklyReport } from "@/data/site-copy";
import { StickerBurst } from "@/components/graphics/BrandStickers";
import { EASE_OUT, reveal, STAGGER } from "@/lib/motion";
import { ReportCard } from "@/components/graphics/ReportCard";

export function WeeklyReport() {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-forest py-24 text-white lg:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(ellipse 50% 45% at 90% 10%, rgba(104,239,63,0.14) 0%, transparent 55%)",
        }}
      />

      <div className="relative mx-auto max-w-[1536px] px-6 sm:px-10">
        <div className="grid items-center gap-10 pb-12 md:grid-cols-[minmax(0,1fr)_340px] md:gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16 lg:pb-16 xl:grid-cols-[minmax(0,1fr)_460px]">
          <div className="relative max-w-[1000px]">
            <motion.h2
              {...reveal(reduce)}
              className="text-balance font-display text-[44px] uppercase leading-[0.9] tracking-[-0.02em] sm:text-[64px] md:text-[56px] lg:text-[80px] xl:text-[96px]"
            >
              {weeklyReport.headline}{" "}
              <span className="text-neon">{weeklyReport.headlineEmphasis}</span>
            </motion.h2>
            <motion.p
              {...reveal(reduce, STAGGER)}
              className="mt-6 max-w-[720px] text-pretty text-xl font-medium leading-snug text-sage sm:text-2xl lg:mt-8 lg:text-[30px]"
            >
              {weeklyReport.intro}{" "}
              <span className="whitespace-nowrap text-neon">Every Monday.</span>
            </motion.p>
          </div>
          <motion.div {...reveal(reduce, STAGGER * 2)} className="relative w-full max-w-[460px] md:max-w-none">
            <StickerBurst className="absolute -right-3 -top-4 z-10 h-9 w-9 sm:-right-4 sm:-top-5 sm:h-10 sm:w-10" tone="neon" />
            <ReportCard data={weeklyReport.card} />
          </motion.div>
        </div>

        {/* Phones swipe through the four tiles; 2 columns from sm, 4 from lg. */}
        <motion.ul
          {...reveal(reduce, 0, { y: 20, amount: 0.2 })}
          className="-mx-6 flex list-none border-t border-white/15 pt-10 lg:pt-12 snap-x snap-mandatory scroll-pl-6 gap-4 overflow-x-auto overflow-y-hidden overscroll-x-contain px-6 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
        >
          {weeklyReport.items.map((item, i) => {
            const Glyph = TILE_ICONS[i % TILE_ICONS.length]!;
            const Visual = TILE_VISUALS[i % TILE_VISUALS.length]!;
            return (
              <li
                key={item.title}
                className="group relative flex w-[78vw] max-w-[320px] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] bg-white/[0.04] p-6 ring-1 ring-white/10 transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:ring-neon/40 sm:w-auto sm:max-w-none"
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
                />
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-neon text-forest">
                    <Glyph size={22} weight="duotone" aria-hidden />
                  </span>
                  <span aria-hidden className="rounded-full bg-white/[0.08] px-3 py-1 font-mono text-xs tracking-[0.08em] text-white/70">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-5 text-balance font-display text-[28px] uppercase leading-[0.95] tracking-[-0.01em] text-white xl:text-[32px]">
                  {item.title}
                </h3>
                <p className="mt-3 text-pretty text-base leading-snug text-fog/80">{item.detail}</p>
                <div aria-hidden className="mt-6 flex-1 content-end">
                  <Visual />
                </div>
              </li>
            );
          })}
        </motion.ul>
        <p className="mt-3 text-center text-xs font-medium uppercase tracking-[0.14em] text-white/40 sm:hidden">
          Swipe for all four
        </p>
      </div>
    </section>
  );
}

const TILE_ICONS: Icon[] = [UsersThree, ChartLineUp, Funnel, ListChecks];

/** Animates once when the tile scrolls in; renders the end state under reduced motion. */
function useTileInView() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  return { ref, on: inView || !!reduce, reduce };
}

function tileTransition(reduce: boolean | null, delay = 0) {
  return reduce ? { duration: 0 } : { duration: 0.9, delay, ease: EASE_OUT };
}

/** Where visitors came from: three source bars. */
function SourcesVisual() {
  const { ref, on, reduce } = useTileInView();
  const rows = [
    { label: "Search", value: 54 },
    { label: "Social", value: 28 },
    { label: "Direct", value: 18 },
  ];
  return (
    <div ref={ref} className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={r.label} className="grid grid-cols-[52px_1fr] items-center gap-3 text-xs text-white/55">
          <span>{r.label}</span>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full origin-left rounded-full bg-neon"
              style={{ width: `${r.value}%`, opacity: 1 - i * 0.25 }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: on ? 1 : 0 }}
              transition={tileTransition(reduce, i * 0.12)}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** What moved: a rising line that draws in. */
function TrendVisual() {
  const { ref, on, reduce } = useTileInView();
  const d = "M2,52 C30,50 44,44 66,40 S104,30 128,24 S170,10 198,6";
  return (
    <div ref={ref}>
      <svg viewBox="0 0 200 58" className="h-14 w-full overflow-visible">
        <path d="M2,56 H198" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <motion.path
          d={d}
          fill="none"
          stroke="#68ef3f"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: on ? 1 : 0 }}
          transition={tileTransition(reduce, 0.1)}
        />
        <motion.circle
          cx="198"
          cy="6"
          r="4"
          fill="#68ef3f"
          initial={{ opacity: 0 }}
          animate={{ opacity: on ? 1 : 0 }}
          transition={tileTransition(reduce, 0.9)}
        />
      </svg>
    </div>
  );
}

/** Where leads go: visits narrowing to calls. */
function FunnelVisual() {
  const { ref, on, reduce } = useTileInView();
  const steps = [
    { label: "Visits", width: 100 },
    { label: "Leads", width: 64 },
    { label: "Calls", width: 34 },
  ];
  return (
    <div ref={ref} className="space-y-1.5">
      {steps.map((s, i) => (
        <motion.div
          key={s.label}
          className="mx-auto flex h-6 items-center justify-center rounded-md text-[11px] font-semibold text-forest"
          style={{ width: `${s.width}%`, backgroundColor: i === 2 ? "#68ef3f" : `rgba(104,239,63,${0.35 + i * 0.2})` }}
          initial={{ scaleX: 0.2, opacity: 0 }}
          animate={{ scaleX: on ? 1 : 0.2, opacity: on ? 1 : 0 }}
          transition={tileTransition(reduce, i * 0.15)}
        >
          {s.label}
        </motion.div>
      ))}
    </div>
  );
}

/** What ships next: a short checklist ticking off. */
function ChecklistVisual() {
  const { ref, on, reduce } = useTileInView();
  const rows = [86, 70, 54];
  return (
    <div ref={ref} className="space-y-2.5">
      {rows.map((w, i) => {
        const done = i < 2;
        return (
          <div key={w} className="flex items-center gap-3">
            <motion.span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                done ? "bg-neon" : "ring-1 ring-white/30"
              }`}
              initial={{ scale: done ? 0.4 : 1 }}
              animate={{ scale: on || !done ? 1 : 0.4 }}
              transition={tileTransition(reduce, 0.2 + i * 0.25)}
            >
              {done && (
                <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                  <path d="M2.5 6.2 5 8.5l4.5-5" stroke="#122314" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </motion.span>
            <span className="h-2 rounded-full bg-white/15" style={{ width: `${w}%` }} />
          </div>
        );
      })}
    </div>
  );
}

const TILE_VISUALS = [SourcesVisual, TrendVisual, FunnelVisual, ChecklistVisual];
