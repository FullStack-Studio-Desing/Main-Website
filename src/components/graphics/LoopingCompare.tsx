"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Gauge, Lock, MagnifyingGlass, TrendUp } from "@phosphor-icons/react";
import { DUR } from "@/lib/motion";
import { useCountTo } from "@/components/graphics/CountUp";
import { ScoreRing } from "@/components/graphics/ScoreRing";
import { DeltaChip } from "@/components/graphics/DeltaChip";

type Phase = "before" | "after";
type Pair = { before: number; after: number };

/** Slow on purpose so the before/after change is easy to follow. */
const COUNT_MS = DUR.count * 1000;
const HOLD_MS: Record<Phase, number> = { before: 3500, after: 5000 };

export type CompareRing = { label: string; before: number; after: number };
export type CompareRow = { term: string; before: string; after: string };
export type CompareChart = {
  label: string;
  value: Pair;
  /** Formats the big counted number. Defaults to en-US thousands separators. */
  format?: (n: number) => string;
  /** Same-length series; the line morphs from one to the other. */
  trend: { before: readonly number[]; after: readonly number[] };
  /** Defaults to the percentage change of `value`, e.g. "+590%". */
  delta?: string;
  icon?: ReactNode;
};

export type LoopingCompareProps = {
  /** Shown in the address bar. */
  url: string;
  /** Tab labels. */
  beforeLabel?: string;
  afterLabel?: string;
  /** Small uppercase line at the top of the body. */
  label?: string;
  /** The big ring (0-100). `delta` defaults to "+N points". */
  score: Pair & { label: string; delta?: string; icon?: ReactNode };
  chart?: CompareChart;
  /** Up to four small 0-100 rings. */
  rings?: readonly CompareRing[];
  rowsLabel?: string;
  rowsIcon?: ReactNode;
  /** Up to three rows shown as before/after pills. */
  rows?: readonly CompareRow[];
  /** Wrap row terms in curly quotes (search terms). */
  quoteRows?: boolean;
  footnote?: string;
  className?: string;
};

const ringCols = ["", "grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-4"] as const;

/** Line + area chart that morphs between the before and after series. */
function TrendChart({
  id,
  before,
  after,
  progress,
}: {
  id: string;
  before: readonly number[];
  after: readonly number[];
  progress: number;
}) {
  const W = 300;
  const H = 96;
  const max = Math.max(...after, ...before) * 1.08;
  const pts = before.map((b, i) => {
    const v = b + (after[i]! - b) * progress;
    return [(i / (before.length - 1)) * W, H - (v / max) * H] as const;
  });
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;
  const [lx, ly] = pts[pts.length - 1]!;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[72px] w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#16A34A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#16A34A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="#16A34A" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="4" fill="#16A34A" />
    </svg>
  );
}

/**
 * Browser-style before/after report card. Once on screen it flips between
 * before (3.5s) and after (5s), counting every number; it pauses off screen,
 * stops for good when the visitor picks a tab, and shows "after" statically
 * with reduced motion.
 */
export function LoopingCompare({
  url,
  beforeLabel = "Before",
  afterLabel = "After",
  label,
  score,
  chart,
  rings,
  rowsLabel,
  rowsIcon,
  rows,
  quoteRows = false,
  footnote,
  className = "",
}: LoopingCompareProps) {
  const prefersReduced = useReducedMotion();
  // The server can't know the setting: render the default first, apply
  // reduced motion after mount so hydration matches.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = mounted && !!prefersReduced;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [phase, setPhase] = useState<Phase>("before");
  const [touched, setTouched] = useState(false);
  const gradientId = `compare-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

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
  // Reduced motion: no loop, so show the result.
  const after = reduce ? !touched || phase === "after" : phase === "after";
  const active: Phase = after ? "after" : "before";
  const chartValue = useCountTo(
    chart ? (after ? chart.value.after : chart.value.before) : 0,
    reduce,
  );
  const progress = useCountTo(after ? 100 : 0, reduce) / 100;
  const format = chart?.format ?? ((n: number) => n.toLocaleString("en-US"));
  const shownRings = rings?.slice(0, 4) ?? [];
  const shownRows = rows?.slice(0, 3) ?? [];

  return (
    <div
      ref={ref}
      className={`overflow-hidden rounded-[24px] bg-white text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)] ${className}`}
    >
      {/* Browser chrome: dots, address bar, before/after toggle. */}
      <div className="relative flex items-center gap-3 border-b border-rule bg-paper px-4 py-3 sm:px-5">
        {/* Phones: window dots + tabs only (a truncated URL reads as broken);
            the address bar joins from sm. */}
        <span className="flex shrink-0 gap-1.5" aria-hidden>
          <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
          <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
          <span className="h-3 w-3 rounded-full bg-[#28C840]" />
        </span>
        <span className="hidden min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm text-body ring-1 ring-rule sm:flex">
          <Lock size={14} weight="bold" className="shrink-0" aria-hidden />
          <span className="truncate">{url}</span>
        </span>
        <div role="tablist" aria-label="Before or after" className="ml-auto inline-flex shrink-0 rounded-full bg-fog p-1">
          {(["before", "after"] as const).map((p) => (
            <button
              key={p}
              role="tab"
              type="button"
              aria-selected={active === p}
              onClick={() => pick(p)}
              className={`relative rounded-full px-3 py-1.5 text-sm font-semibold transition-colors duration-200 before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] sm:px-4 ${
                active === p ? "bg-ink text-white" : "text-body hover:text-ink"
              }`}
            >
              {p === "before" ? beforeLabel : afterLabel}
            </button>
          ))}
        </div>
        {/* Scan line, replayed on every flip. */}
        {!reduce && (
          <motion.span
            key={phase}
            aria-hidden
            className="absolute bottom-[-1px] left-0 h-[2px] bg-neon"
            initial={{ width: "0%", opacity: 1 }}
            animate={{ width: "100%", opacity: [1, 1, 0] }}
            transition={{ duration: DUR.count, ease: "easeOut" }}
          />
        )}
      </div>

      <div className="p-5 sm:px-7 sm:py-5">
        {label && (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-body">{label}</p>
        )}

        {/* Overall score + optional trend. */}
        <div
          className={`grid gap-5 sm:items-center ${label ? "mt-4" : ""} ${
            chart ? "sm:grid-cols-[auto_1fr]" : ""
          }`}
        >
          <div className="flex items-center gap-4">
            <ScoreRing score={after ? score.after : score.before} reduce={reduce} size={116} textClass="text-[40px]" />
            <div>
              <p className="flex items-center gap-1.5 text-sm font-medium text-body">
                {score.icon ?? <Gauge size={16} weight="bold" aria-hidden />}
                {score.label}
              </p>
              <div className="mt-1.5">
                <DeltaChip text={score.delta ?? `+${score.after - score.before} points`} show={after} />
              </div>
            </div>
          </div>

          {chart && (
            <div className="rounded-2xl bg-paper p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-1.5 text-sm font-medium text-body">
                  {chart.icon ?? <TrendUp size={16} weight="bold" aria-hidden />}
                  {chart.label}
                </p>
                <DeltaChip
                  text={
                    chart.delta ??
                    `+${Math.round((chart.value.after / chart.value.before - 1) * 100)}%`
                  }
                  show={after}
                />
              </div>
              <p className="mt-1 font-display text-[34px] leading-none tabular-nums text-ink">
                {format(chartValue)}
              </p>
              <div className="mt-2">
                <TrendChart id={gradientId} before={chart.trend.before} after={chart.trend.after} progress={progress} />
              </div>
            </div>
          )}
        </div>

        {/* Category rings. */}
        {shownRings.length > 0 && (
          <ul className={`mt-5 grid gap-2 border-t border-rule pt-5 ${ringCols[shownRings.length]}`}>
            {shownRings.map((m) => (
              <li key={m.label} className="flex flex-col items-center text-center">
                <ScoreRing
                  score={after ? m.after : m.before}
                  reduce={reduce}
                  size={64}
                  stroke={9}
                  textClass="text-[22px]"
                />
                <span className="mt-2 text-[13px] font-medium leading-tight text-ink sm:text-sm">{m.label}</span>
                <span className="mt-1">
                  <DeltaChip text={`+${m.after - m.before}`} show={after} />
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* Before/after rows. */}
        {shownRows.length > 0 && (
          <div className="mt-5 border-t border-rule pt-4">
            {rowsLabel && (
              <p className="flex items-center gap-1.5 text-sm font-medium text-body">
                {rowsIcon ?? <MagnifyingGlass size={16} weight="bold" aria-hidden />}
                {rowsLabel}
              </p>
            )}
            <ul className={`divide-y divide-rule ${rowsLabel ? "mt-2" : ""}`}>
              {shownRows.map((k) => {
                const value = after ? k.after : k.before;
                // "Not ranked", "None": nothing to build on yet, so red.
                const numeric = /\d/.test(k.before);
                return (
                  <li key={k.term} className="flex items-center justify-between gap-4 py-2">
                    <span className="text-[15px] text-ink">
                      {quoteRows ? <>&ldquo;{k.term}&rdquo;</> : k.term}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold tabular-nums transition-colors duration-[1200ms] ${
                        after
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : numeric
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
        )}

        {footnote && <p className="mt-3 text-xs text-body">{footnote}</p>}
      </div>
    </div>
  );
}
