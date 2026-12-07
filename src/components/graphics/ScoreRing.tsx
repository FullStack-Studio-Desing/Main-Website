"use client";

import { useCountTo } from "@/components/graphics/CountUp";

/** Lighthouse-style colour bands (status.good / warn / bad). */
export function scoreColor(score: number) {
  if (score >= 90) return "#16A34A";
  if (score >= 50) return "#F59E0B";
  return "#EF4444";
}

/** 0-100 score ring whose arc, number and colour count to `score`. */
export function ScoreRing({
  score,
  reduce,
  size = 132,
  stroke = 10,
  textClass = "text-[44px]",
  trackClass = "text-fog",
}: {
  score: number;
  /** Pass the caller's useReducedMotion() value; read internally when omitted. */
  reduce?: boolean | null;
  /** Rendered width and height in px. */
  size?: number;
  /** Stroke width in the 120-unit viewBox. */
  stroke?: number;
  textClass?: string;
  /** Text colour class for the empty track. */
  trackClass?: string;
}) {
  const shown = useCountTo(score, reduce);
  const r = 60 - stroke / 2 - 1;
  const c = 2 * Math.PI * r;
  const color = scoreColor(shown);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className={trackClass} />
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
