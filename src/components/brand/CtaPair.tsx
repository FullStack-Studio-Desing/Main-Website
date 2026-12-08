"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "@phosphor-icons/react";
import { btnGlass, btnPrimary } from "@/components/buttons";
import { cn } from "@/lib/utils";
import { entrance as entranceProps, type Entrance } from "@/lib/motion";

export type CtaLink = { label: string; href: string };

/**
 * Heroes and spotlights use md, banners (free audit) lg. The md primary is
 * 16px on purpose: that is what the homepage buttons actually render (the
 * neon base's text-base wins over their text-[17px]), while the outline
 * secondary renders 17px.
 */
const primarySizes = { md: "h-14 text-base", lg: "h-16 text-lg" } as const;
const secondarySizes = { md: "h-14 text-[17px]", lg: "h-16 text-lg" } as const;

/** Light-surface secondary: the outline button from the homepage hero. */
const outline =
  "inline-flex items-center justify-center rounded-action border border-ink/15 bg-white font-medium text-ink transition-colors duration-200 hover:bg-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon active:scale-[0.99]";

/**
 * Primary (neon, with arrow) plus an optional secondary. On phones two short
 * labels sit side by side in a 2-column grid; pass `stack` for long labels.
 * From `sm` up they sit inline. `note` sits beside them ("No cost. No obligation.").
 */
export function CtaPair({
  primary,
  secondary,
  note,
  tone = "light",
  size = "md",
  stack = false,
  align = "start",
  entrance = "reveal",
  delay = 0,
  className,
}: {
  primary: CtaLink;
  secondary?: CtaLink;
  note?: string;
  tone?: "light" | "dark";
  size?: keyof typeof primarySizes;
  stack?: boolean;
  align?: "start" | "center";
  entrance?: Entrance;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const dark = tone === "dark";
  const pairGrid = !!secondary && !stack;
  const pad = size === "lg" ? "px-4 sm:px-9" : "px-4 sm:px-7";

  return (
    <motion.div
      {...entranceProps(entrance, reduce, delay)}
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6",
        align === "center" && "items-center sm:justify-center",
        className,
      )}
    >
      <div
        className={cn(
          "w-full sm:flex sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4",
          pairGrid ? "grid grid-cols-2 gap-3" : "flex flex-col gap-3",
        )}
      >
        <Link
          href={primary.href}
          className={cn(btnPrimary, "group/btn w-full sm:w-auto sm:whitespace-nowrap", primarySizes[size], pad)}
        >
          {primary.label}
          <ArrowRight
            size={size === "lg" ? 22 : 20}
            weight="bold"
            className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
            aria-hidden
          />
        </Link>
        {secondary && (
          <Link
            href={secondary.href}
            className={cn(
              dark ? btnGlass : outline,
              "w-full sm:w-auto sm:whitespace-nowrap",
              secondarySizes[size],
              pad,
            )}
          >
            {secondary.label}
          </Link>
        )}
      </div>
      {note && (
        <span
          className={cn(
            "text-center text-base font-medium sm:text-left",
            dark ? "text-white/70" : "text-body",
          )}
        >
          {note}
        </span>
      )}
    </motion.div>
  );
}
