"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { DUR } from "@/lib/motion";

/**
 * Counts from the last shown value to `to` with an ease-out-cubic curve;
 * jumps straight there with reduced motion. Pass `reduce` when the caller
 * already has it, otherwise the hook reads it.
 */
export function useCountTo(to: number, reduce?: boolean | null, ms = DUR.count * 1000) {
  const prefersReduced = useReducedMotion();
  const still = reduce === undefined ? prefersReduced : reduce;
  const [value, setValue] = useState(to);
  const from = useRef(to);

  useEffect(() => {
    if (still) {
      setValue(to);
      from.current = to;
      return;
    }
    const start = performance.now();
    const origin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(origin + (to - origin) * eased);
      setValue(next);
      from.current = next;
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, still, ms]);

  return value;
}

/** A number that counts to `value` whenever it changes. Tabular figures, so it never shifts layout. */
export function CountUp({
  value,
  format = (n) => n.toLocaleString("en-US"),
  ms,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  ms?: number;
  className?: string;
}) {
  const shown = useCountTo(value, undefined, ms);
  return <span className={`tabular-nums ${className ?? ""}`}>{format(shown)}</span>;
}
