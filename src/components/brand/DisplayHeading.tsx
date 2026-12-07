"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { entrance as entranceProps, type Entrance } from "@/lib/motion";

/** Type scale from the homepage (plan §1.2). */
const sizes = {
  /** Homepage hero h1. */
  hero: "text-[11.3vw] leading-[0.88] tracking-[-0.03em] sm:text-[10vw] sm:landscape:text-[clamp(1.45rem,6.45vw,5.85rem)]",
  /** Free audit banner. */
  banner: "text-[15vw] leading-[0.88] tracking-[-0.03em] sm:text-[88px] xl:text-[min(92px,6.5vw)]",
  /** Platform spotlights. */
  section: "text-[48px] leading-[0.9] tracking-[-0.02em] sm:text-[68px] lg:text-[84px]",
  card: "text-[28px] leading-[0.95] tracking-[-0.01em] sm:text-[36px] lg:text-[44px]",
} as const;

const tags = { h1: motion.h1, h2: motion.h2, h3: motion.h3, p: motion.p } as const;

/**
 * Lilita uppercase headline with an optional emphasis tail in an accent
 * colour ("Show up the moment **they search**").
 */
export function DisplayHeading({
  as = "h2",
  size = "section",
  tone = "light",
  emphasis,
  accent,
  entrance = "reveal",
  delay = 0,
  className,
  children,
}: {
  as?: keyof typeof tags;
  size?: keyof typeof sizes;
  tone?: "light" | "dark";
  emphasis?: ReactNode;
  /** CSS colour for the emphasis. Defaults to leaf on light, neon on dark. */
  accent?: string;
  entrance?: Entrance;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const Tag = tags[as];
  const dark = tone === "dark";

  return (
    <Tag
      {...entranceProps(entrance, reduce, delay)}
      className={cn(
        "font-display uppercase",
        dark ? "text-white" : "text-ink",
        sizes[size],
        className,
      )}
    >
      {children}
      {emphasis != null && (
        <>
          {" "}
          <span
            className={accent ? undefined : dark ? "text-neon" : "text-leaf"}
            style={accent ? { color: accent } : undefined}
          >
            {emphasis}
          </span>
        </>
      )}
    </Tag>
  );
}
