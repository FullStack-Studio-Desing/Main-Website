"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle,
  Gauge,
  MagnifyingGlass,
  TrendUp,
} from "@phosphor-icons/react";
import { audit } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";

const ease = [0.16, 1, 0.3, 1] as const;

type Phase = "before" | "after";

/** Slow on purpose so the before/after change is easy to follow. */
const COUNT_MS = 1800;
const HOLD_MS: Record<Phase, number> = { before: 3500, after: 5000 };

/** Lighthouse-style colour bands. */
function scoreColor(score: number) {
  if (score >= 90) return "#16A34A";
  if (score >= 50) return "#F59E0B";
  return "#EF4444";
}

/** Counts from the last shown value to `to`; jumps straight there with reduced motion. */
function useCountTo(to: number, reduce: boolean | null) {
  const [value, setValue] = useState(to);
  const from = useRef(to);

  useEffect(() => {
    if (reduce) {
      setValue(to);
      from.current = to;
      return;
    }
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(origin + (to - origin) * eased);
      setValue(next);
      from.current = next;
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, reduce]);

  return value;
}

function ScoreRing({ score, reduce }: { score: number; reduce: boolean | null }) {
  const shown = useCountTo(score, reduce);
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = scoreColor(shown);

  return (
    <div className="relative h-[132px] w-[132px] shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-fog" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown / 100)}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-display text-[44px] leading-none"
        style={{ color }}
      >
        {shown}
      </span>
    </div>
  );
}

function MetricBar({
  label,
  value,
  reduce,
}: {
  label: string;
  value: number;
  reduce: boolean | null;
}) {
  const shown = useCountTo(value, reduce);
  return (
    <li>
      <div className="flex items-baseline justify-between text-[15px]">
        <span className="font-medium text-ink">{label}</span>
        <span className="font-semibold tabular-nums" style={{ color: scoreColor(shown) }}>
          {shown}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-fog">
        <div
          className="h-full rounded-full"
          style={{ width: `${shown}%`, backgroundColor: scoreColor(shown) }}
        />
      </div>
    </li>
  );
}

function SampleReport() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [phase, setPhase] = useState<Phase>("before");
  const [touched, setTouched] = useState(false);
  const s = audit.sample;

  // Once on screen, keep flipping before <-> after until the visitor picks one.
  useEffect(() => {
    if (!inView || touched || reduce) return;
    const t = setTimeout(
      () => setPhase((p) => (p === "before" ? "after" : "before")),
      HOLD_MS[phase],
    );
    return () => clearTimeout(t);
  }, [inView, touched, reduce, phase]);

  const pick = (p: Phase) => {
    setTouched(true);
    setPhase(p);
  };
  const after = phase === "after";
  const traffic = useCountTo(after ? s.traffic.after : s.traffic.before, reduce);

  return (
    <div ref={ref} className="rounded-[28px] bg-white p-5 text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-body">{s.label}</p>
          <p className="mt-1 text-lg font-semibold">{s.business}</p>
        </div>
        <div role="tablist" aria-label="Before or after" className="inline-flex rounded-full bg-fog p-1">
          {(["before", "after"] as const).map((p) => (
            <button
              key={p}
              role="tab"
              type="button"
              aria-selected={phase === p}
              onClick={() => pick(p)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
                phase === p ? "bg-ink text-white" : "text-body hover:text-ink"
              }`}
            >
              {p === "before" ? s.before : s.after}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 flex flex-col gap-7 sm:flex-row sm:items-center">
        <div className="flex items-center gap-5">
          <ScoreRing score={after ? s.score.after : s.score.before} reduce={reduce} />
          <div>
            <p className="flex items-center gap-1.5 text-sm font-medium text-body">
              <Gauge size={16} weight="bold" aria-hidden />
              {s.scoreLabel}
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-body">
              <TrendUp size={16} weight="bold" aria-hidden />
              {s.trafficLabel}
            </p>
            <p className="mt-1 font-display text-[36px] leading-none tabular-nums text-ink">
              {traffic.toLocaleString("en-US")}
            </p>
          </div>
        </div>

        <ul className="grid flex-1 gap-4">
          {s.metrics.map((m) => (
            <MetricBar key={m.label} label={m.label} value={after ? m.after : m.before} reduce={reduce} />
          ))}
        </ul>
      </div>

      <div className="mt-8 border-t border-rule pt-6">
        <p className="flex items-center gap-1.5 text-sm font-medium text-body">
          <MagnifyingGlass size={16} weight="bold" aria-hidden />
          {s.keywordsLabel}
        </p>
        <ul className="mt-3 divide-y divide-rule">
          {s.keywords.map((k) => {
            const value = after ? k.after : k.before;
            const ranked = value.startsWith("#");
            return (
              <li key={k.term} className="flex items-center justify-between gap-4 py-3">
                <span className="text-[15px] text-ink">&ldquo;{k.term}&rdquo;</span>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold tabular-nums transition-colors duration-[1200ms] ${
                    after
                      ? "bg-[#DCFCE7] text-[#15803D]"
                      : ranked
                        ? "bg-[#FEF3C7] text-[#B45309]"
                        : "bg-[#FEE2E2] text-[#B91C1C]"
                  }`}
                >
                  {value}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="mt-5 text-xs text-body">{s.footnote}</p>
    </div>
  );
}

/** Free audit offer with a before/after sample report. Sits right under the hero. */
export function FreeAudit() {
  const reduce = useReducedMotion();

  const reveal = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.25 },
          transition: { duration: 0.7, delay, ease },
        };

  return (
    <section
      id="free-audit"
      className="flex min-h-[100dvh] scroll-mt-24 items-center overflow-hidden bg-forest py-20 text-white sm:py-24"
    >
      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-6 sm:px-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <motion.p
            {...reveal(0)}
            className="text-sm font-semibold uppercase tracking-[0.18em] text-neon sm:text-base"
          >
            {audit.eyebrow}
          </motion.p>

          <motion.h2 {...reveal(0.05)} className="mt-4 font-display uppercase tracking-[-0.03em]">
            <span className="relative inline-block text-[30vw] leading-[0.78] text-neon sm:text-[220px] lg:text-[240px]">
              {audit.freeWord}
              <span
                aria-hidden
                className="absolute left-full top-0 -ml-2 inline-flex h-20 w-20 rotate-12 items-center justify-center rounded-full bg-white font-display text-[34px] tracking-normal text-forest shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] sm:-ml-3 sm:h-24 sm:w-24 sm:text-[42px]"
              >
                {audit.sticker}
              </span>
            </span>
            <span className="mt-3 block text-[13vw] leading-[0.9] sm:text-[84px] lg:text-[88px]">
              {audit.headline}
            </span>
          </motion.h2>

          <motion.p {...reveal(0.1)} className="mt-6 max-w-[34rem] text-xl leading-snug text-white/80 sm:text-2xl">
            {audit.intro}
          </motion.p>

          <motion.ul {...reveal(0.15)} className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
            {audit.checks.map((c) => (
              <li key={c} className="flex items-center gap-2 text-lg font-semibold">
                <CheckCircle size={24} weight="fill" className="text-neon" aria-hidden />
                {c}
              </li>
            ))}
          </motion.ul>

          <motion.div {...reveal(0.2)} className="mt-10">
            <Link
              href={audit.ctaHref}
              className={`${btnPrimary} group/btn h-16 w-full px-9 text-lg sm:w-auto`}
            >
              {audit.cta}
              <ArrowRight
                size={22}
                weight="bold"
                className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </motion.div>
        </div>

        <motion.div {...reveal(0.1)}>
          <SampleReport />
        </motion.div>
      </div>
    </section>
  );
}
