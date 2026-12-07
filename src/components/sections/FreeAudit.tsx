"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle,
  CircleNotch,
  Gauge,
  MagnifyingGlass,
  TrendUp,
} from "@phosphor-icons/react";
import { audit } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";

const ease = [0.16, 1, 0.3, 1] as const;

type Status = "idle" | "sending" | "sent" | "error";
type Phase = "before" | "after";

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
      const t = Math.min(1, (now - start) / 900);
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
          className="h-full rounded-full transition-[width,background-color] duration-[900ms] ease-out"
          style={{ width: `${value}%`, backgroundColor: scoreColor(value) }}
        />
      </div>
    </li>
  );
}

function SampleReport() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [phase, setPhase] = useState<Phase>("before");
  const [touched, setTouched] = useState(false);
  const s = audit.sample;

  // First time the card is on screen, show the "before" state, then flip to "after".
  useEffect(() => {
    if (!inView || touched) return;
    const t = setTimeout(() => setPhase("after"), reduce ? 0 : 2000);
    return () => clearTimeout(t);
  }, [inView, touched, reduce]);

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
                  className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold tabular-nums transition-colors duration-500 ${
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

function AuditForm() {
  const [status, setStatus] = useState<Status>("idle");
  const f = audit.form;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const website = String(data.get("website") || "").trim();
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") || "").trim(),
          email: String(data.get("email") || "").trim(),
          company: website,
          service: f.service,
          message: `Free website audit request for ${website}`,
        }),
      });
      if (!res.ok) throw new Error("Request failed");
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <p className="mt-10 flex items-center gap-3 rounded-2xl bg-white/10 px-5 py-4 text-lg font-medium text-white">
        <CheckCircle size={26} weight="fill" className="shrink-0 text-neon" aria-hidden />
        {f.sent}
      </p>
    );
  }

  const field =
    "h-14 w-full rounded-action border border-white/15 bg-white/10 px-5 text-[17px] text-white placeholder:text-white/55 focus:border-neon focus:outline-none focus:ring-4 focus:ring-neon/25";

  return (
    <form onSubmit={onSubmit} className="mt-10 grid gap-3 sm:grid-cols-2">
      <label className="sm:col-span-2">
        <span className="sr-only">Website</span>
        <input name="website" type="text" inputMode="url" required placeholder={f.website} className={field} />
      </label>
      <label>
        <span className="sr-only">Name</span>
        <input name="name" type="text" required autoComplete="name" placeholder={f.name} className={field} />
      </label>
      <label>
        <span className="sr-only">Email</span>
        <input name="email" type="email" required autoComplete="email" placeholder={f.email} className={field} />
      </label>
      <button
        type="submit"
        disabled={status === "sending"}
        className={`${btnPrimary} group/btn h-14 w-full px-7 text-[17px] disabled:opacity-70 sm:col-span-2`}
      >
        {status === "sending" ? (
          <>
            <CircleNotch size={20} weight="bold" className="animate-spin" aria-hidden />
            {f.sending}
          </>
        ) : (
          <>
            {f.submit}
            <ArrowRight
              size={20}
              weight="bold"
              className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
              aria-hidden
            />
          </>
        )}
      </button>
      {status === "error" && (
        <p className="text-sm font-medium text-[#FCA5A5] sm:col-span-2" role="alert">
          {f.error}
        </p>
      )}
    </form>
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
    <section id="free-audit" className="scroll-mt-24 bg-forest py-20 text-white sm:py-24 lg:py-32">
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 sm:px-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <motion.span
            {...reveal(0)}
            className="inline-flex items-center rounded-full bg-neon px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest"
          >
            {audit.eyebrow}
          </motion.span>

          <motion.h2
            {...reveal(0.05)}
            className="mt-6 font-display text-[48px] uppercase leading-[0.9] tracking-[-0.02em] sm:text-[68px] lg:text-[80px]"
          >
            {audit.headline} <span className="text-neon">{audit.headlineEmphasis}</span>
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

          <motion.div {...reveal(0.2)}>
            <AuditForm />
          </motion.div>
        </div>

        <motion.div {...reveal(0.1)}>
          <SampleReport />
        </motion.div>
      </div>
    </section>
  );
}
