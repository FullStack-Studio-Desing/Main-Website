"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { STAGGER, entrance as entranceProps, type Entrance } from "@/lib/motion";

/**
 * Big check-badge list from the platform spotlights. Names only, at most four
 * items. Items stagger in from `delay`.
 */
export function CheckList({
  items,
  accent,
  columns = 2,
  tone = "light",
  entrance = "reveal",
  delay = 0,
  className,
}: {
  items: readonly string[];
  /** CSS colour for the check badges. */
  accent: string;
  columns?: 1 | 2;
  tone?: "light" | "dark";
  entrance?: Entrance;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <ul
      className={cn(
        "grid gap-x-8 gap-y-5 lg:gap-x-6 xl:gap-x-8",
        columns === 2 && "sm:grid-cols-2",
        className,
      )}
    >
      {items.map((item, i) => (
        <motion.li
          key={item}
          {...entranceProps(entrance, reduce, delay + i * STAGGER)}
          className={cn(
            "flex items-center gap-3 text-xl font-semibold sm:text-[22px] lg:text-xl xl:text-[22px]",
            tone === "dark" ? "text-white" : "text-ink",
          )}
        >
          <span
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: accent }}
            aria-hidden
          >
            <Check size={16} weight="bold" />
          </span>
          {item}
        </motion.li>
      ))}
    </ul>
  );
}
