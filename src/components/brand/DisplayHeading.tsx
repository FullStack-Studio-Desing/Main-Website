"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { entrance as entranceProps, type Entrance } from "@/lib/motion";

/**
 * Type scale from the homepage (plan §1.2). Line height lives apart from the
 * size so a `text-[...]` override passed in `className` keeps it: tailwind-merge
 * drops any `leading-*` that comes before a font-size class.
 */
const sizes = {
  /** Homepage hero h1. */
  hero: {
    text: "text-[11.3vw] tracking-[-0.03em] sm:text-[10vw] sm:landscape:text-[clamp(1.45rem,6.45vw,5.85rem)]",
    leading: "leading-[0.88]",
  },
  /** Free audit banner. */
  banner: {
    text: "text-[15vw] tracking-[-0.03em] sm:text-[88px] xl:text-[min(92px,6.5vw)]",
    leading: "leading-[0.88]",
  },
  /** Platform spotlights. */
  section: {
    text: "text-[48px] tracking-[-0.02em] sm:text-[68px] lg:text-[84px]",
    leading: "leading-[0.9]",
  },
  card: {
    text: "text-[28px] tracking-[-0.01em] sm:text-[36px] lg:text-[44px]",
    leading: "leading-[0.95]",
  },
} as const;

/** Split `leading-*` (any variant) out of a class string so it can go last. */
function splitLeading(className?: string) {
  const rest: string[] = [];
  const leading: string[] = [];
  for (const token of (className ?? "").split(/\s+/)) {
    if (!token) continue;
    (/(^|:)!?leading-/.test(token) ? leading : rest).push(token);
  }
  return { rest: rest.join(" "), leading: leading.join(" ") };
}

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
  id,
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
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const Tag = tags[as];
  const dark = tone === "dark";
  const user = splitLeading(className);

  return (
    <Tag
      id={id}
      {...entranceProps(entrance, reduce, delay)}
      className={cn(
        "font-display uppercase",
        dark ? "text-white" : "text-ink",
        sizes[size].text,
        user.rest,
        // Leading after every size class (built-in, then overrides) so a
        // font-size override never wipes it.
        sizes[size].leading,
        user.leading,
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
