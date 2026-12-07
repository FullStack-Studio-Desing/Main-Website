"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarCheck, ChartBar } from "@phosphor-icons/react";
import { DUR, EASE_OUT, STAGGER } from "@/lib/motion";
import { DeltaChip } from "@/components/graphics/DeltaChip";

export type ReportCardData = {
  title: string;
  when: string;
  metric: string;
  value: number;
  delta: string;
  bars: readonly number[];
  rows: readonly { label: string; value: string; delta: string }[];
  next?: string;
  footnote?: string;
};

/**
 * A static weekly-report widget (white card, sits on forest). The bars grow
 * once when it scrolls into view; no loop. Reduced motion keeps the same
 * `initial` for hydration and jumps to the final state.
 */
export function ReportCard({ data, className = "" }: { data: ReportCardData; className?: string }) {
  const reduce = useReducedMotion();
  const max = Math.max(...data.bars);
  const last = data.bars.length - 1;

  return (
    <div
      className={`overflow-hidden rounded-[24px] bg-white text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)] ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-rule bg-paper px-5 py-3.5">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
          <CalendarCheck size={18} weight="duotone" className="text-leaf" aria-hidden />
          {data.title}
        </p>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-medium tabular-nums text-body ring-1 ring-rule">
          {data.when}
        </span>
      </div>

      <div className="p-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-medium text-body">
              <ChartBar size={16} weight="bold" aria-hidden />
              {data.metric}
            </p>
            <p className="mt-1 flex items-center gap-2">
              <span className="font-display text-[44px] leading-none tabular-nums text-ink">{data.value}</span>
              <DeltaChip text={data.delta} />
            </p>
          </div>

          {/* Weekly bars, this week highlighted. */}
          <div className="flex h-[64px] items-end gap-1.5" aria-hidden>
            {data.bars.map((b, i) => (
              <motion.span
                key={i}
                className={`w-2.5 origin-bottom rounded-full ${i === last ? "bg-neon" : "bg-mint"}`}
                style={{ height: `${Math.round((b / max) * 100)}%` }}
                initial={{ scaleY: 0.08 }}
                {...(reduce
                  ? { animate: { scaleY: 1 }, transition: { duration: 0 } }
                  : {
                      whileInView: { scaleY: 1 },
                      viewport: { once: true, amount: 0.6 },
                      transition: { duration: DUR.slow, delay: i * STAGGER, ease: EASE_OUT },
                    })}
              />
            ))}
          </div>
        </div>

        <ul className="mt-4 divide-y divide-rule border-t border-rule">
          {data.rows.map((r) => (
            <li key={r.label} className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
              <span className="text-body">{r.label}</span>
              <span className="flex items-center gap-2">
                <span className="font-semibold tabular-nums text-ink">{r.value}</span>
                <DeltaChip text={r.delta} />
              </span>
            </li>
          ))}
        </ul>

        {data.next && (
          <p className="mt-2 flex items-start gap-2 rounded-2xl bg-mint px-3.5 py-2.5 text-sm font-medium leading-snug text-ink">
            <ArrowRight size={16} weight="bold" className="mt-0.5 shrink-0 text-leaf" aria-hidden />
            {data.next}
          </p>
        )}

        {data.footnote && <p className="mt-3 text-xs text-body">{data.footnote}</p>}
      </div>
    </div>
  );
}
