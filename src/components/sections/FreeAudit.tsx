"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Gauge,
  Lock,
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

function ScoreRing({
  score,
  reduce,
  size = 132,
  stroke = 10,
  textClass = "text-[44px]",
}: {
  score: number;
  reduce: boolean | null;
  size?: number;
  stroke?: number;
  textClass?: string;
}) {
  const shown = useCountTo(score, reduce);
  const r = 60 - stroke / 2 - 1;
  const c = 2 * Math.PI * r;
  const color = scoreColor(shown);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-fog" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown / 100)}
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center font-display leading-none ${textClass}`}
        style={{ color }}
      >
        {shown}
      </span>
    </div>
  );
}

/** Green "+N" chip that fades in once the after-numbers have mostly landed. */
function Delta({ text, show }: { text: string; show: boolean }) {
  return (
    <span
      aria-hidden={!show}
      className={`inline-flex items-center rounded-full bg-[#DCFCE7] px-2 py-0.5 text-xs font-bold tabular-nums text-[#15803D] transition-[opacity,transform] duration-500 ${
        show ? "translate-y-0 opacity-100 delay-[1200ms]" : "translate-y-1 opacity-0"
      }`}
    >
      {text}
    </span>
  );
}

/** 12-month visits line that morphs between the before and after series. */
function TrafficChart({
  before,
  after,
  progress,
}: {
  before: readonly number[];
  after: readonly number[];
  progress: number;
}) {
  const W = 300;
  const H = 96;
  const max = Math.max(...after) * 1.08;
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
        <linearGradient id="audit-traffic-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#16A34A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#16A34A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#audit-traffic-fill)" />
      <path d={line} fill="none" stroke="#16A34A" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="4" fill="#16A34A" />
    </svg>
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
  const progress = useCountTo(after ? 100 : 0, reduce) / 100;

  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-[24px] bg-white text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)]"
    >
      {/* Browser chrome: dots, address bar, before/after toggle. */}
      <div className="relative flex items-center gap-3 border-b border-rule bg-paper px-4 py-3 sm:px-5">
        <span className="hidden gap-1.5 sm:flex" aria-hidden>
          <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
          <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
          <span className="h-3 w-3 rounded-full bg-[#28C840]" />
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm text-body ring-1 ring-rule">
          <Lock size={14} weight="bold" className="shrink-0" aria-hidden />
          <span className="truncate">{s.url}</span>
        </span>
        <div role="tablist" aria-label="Before or after" className="inline-flex shrink-0 rounded-full bg-fog p-1">
          {(["before", "after"] as const).map((p) => (
            <button
              key={p}
              role="tab"
              type="button"
              aria-selected={phase === p}
              onClick={() => pick(p)}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors duration-200 sm:px-4 ${
                phase === p ? "bg-ink text-white" : "text-body hover:text-ink"
              }`}
            >
              {p === "before" ? s.before : s.after}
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
            transition={{ duration: COUNT_MS / 1000, ease: "easeOut" }}
          />
        )}
      </div>

      <div className="p-5 sm:px-7 sm:py-5">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-body">
          {s.label} &middot; {s.business}
        </p>

        {/* Overall score + traffic trend. */}
        <div className="mt-4 grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="flex items-center gap-4">
            <ScoreRing score={after ? s.score.after : s.score.before} reduce={reduce} size={116} textClass="text-[40px]" />
            <div>
              <p className="flex items-center gap-1.5 text-sm font-medium text-body">
                <Gauge size={16} weight="bold" aria-hidden />
                {s.scoreLabel}
              </p>
              <div className="mt-1.5">
                <Delta text={`+${s.score.after - s.score.before} points`} show={after} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-paper p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="flex items-center gap-1.5 text-sm font-medium text-body">
                <TrendUp size={16} weight="bold" aria-hidden />
                {s.trafficLabel}
              </p>
              <Delta
                text={`+${Math.round((s.traffic.after / s.traffic.before - 1) * 100)}%`}
                show={after}
              />
            </div>
            <p className="mt-1 font-display text-[34px] leading-none tabular-nums text-ink">
              {traffic.toLocaleString("en-US")}
            </p>
            <div className="mt-2">
              <TrafficChart before={s.trafficTrend.before} after={s.trafficTrend.after} progress={progress} />
            </div>
          </div>
        </div>

        {/* Four category rings. */}
        <ul className="mt-5 grid grid-cols-4 gap-2 border-t border-rule pt-5">
          {s.metrics.map((m) => (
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
                <Delta text={`+${m.after - m.before}`} show={after} />
              </span>
            </li>
          ))}
        </ul>

        {/* Keyword rankings. */}
        <div className="mt-5 border-t border-rule pt-4">
          <p className="flex items-center gap-1.5 text-sm font-medium text-body">
            <MagnifyingGlass size={16} weight="bold" aria-hidden />
            {s.keywordsLabel}
          </p>
          <ul className="mt-2 divide-y divide-rule">
            {s.keywords.map((k) => {
              const value = after ? k.after : k.before;
              const ranked = value.startsWith("#");
              return (
                <li key={k.term} className="flex items-center justify-between gap-4 py-2">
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

        <p className="mt-3 text-xs text-body">{s.footnote}</p>
      </div>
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
      className="relative flex min-h-[100dvh] scroll-mt-24 items-center overflow-hidden bg-forest py-20 text-white sm:py-24"
    >
      {/* Faint grid for texture, fading out toward the edges. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]"
      />

      <div className="relative mx-auto grid w-full max-w-[1360px] items-center gap-12 px-6 sm:px-10 xl:grid-cols-[5fr_6fr] xl:gap-24">
        <div>
          <motion.h2
            {...reveal(0)}
            className="font-display text-[15vw] uppercase leading-[0.88] tracking-[-0.03em] sm:text-[88px] xl:text-[min(92px,6.5vw)]"
          >
            {audit.headline} <span className="text-neon">{audit.headlineEmphasis}</span>
          </motion.h2>

          <motion.span
            {...reveal(0.08)}
            className="mt-7 inline-flex items-center rounded-full bg-neon px-5 py-2 font-display text-[26px] uppercase leading-none tracking-[-0.01em] text-forest sm:text-[30px]"
          >
            {audit.badge}
          </motion.span>

          <motion.p {...reveal(0.1)} className="mt-6 max-w-[34rem] text-xl leading-snug text-white/80 sm:text-2xl">
            {audit.intro}
          </motion.p>

          <motion.div {...reveal(0.2)} className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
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
            <span className="text-center text-base font-medium text-white/70 sm:text-left">{audit.ctaNote}</span>
          </motion.div>

          <motion.div
            {...reveal(0.25)}
            className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 border-t border-white/10 pt-8 sm:justify-start"
          >
            <span className="basis-full text-center text-sm font-semibold uppercase tracking-[0.16em] text-white/55 sm:basis-auto sm:text-left">
              {audit.toolsLabel}
            </span>
            {audit.tools.map((t) => (
              <Image
                key={t.name}
                src={t.logo}
                alt={t.name}
                width={t.width}
                height={t.height}
                className="w-auto"
                style={{ height: t.displayHeight }}
                unoptimized
              />
            ))}
          </motion.div>
        </div>

        <motion.div {...reveal(0.1)} className="relative mx-auto w-full max-w-[720px] xl:max-w-none">
          {/* Neon glow behind the report. */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-10 rounded-full bg-neon/20 blur-[90px]"
          />
          <div className="relative">
            <SampleReport />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
