"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { crew, type CrewId } from "@/data/crew";
import { DUR, EASE_OUT, reveal } from "@/lib/motion";

const slide: Record<"left" | "right" | "bottom", { x?: number; y?: number }> = {
  left: { x: -32 },
  right: { x: 32 },
  bottom: { y: 40 },
};

/**
 * One crew character. `full` shows the whole body (square box); `bust` crops
 * to head and shoulders in a square box. Size it with `className` (width);
 * the box keeps its aspect ratio, so nothing shifts while it loads.
 * `float` adds a gentle idle bob that only runs while the mascot is on screen.
 */
export function CrewMascot({
  character,
  crop = "full",
  float = false,
  enterFrom,
  onMount = false,
  delay = 0,
  priority = false,
  sizes,
  alt,
  className,
}: {
  character: CrewId;
  crop?: "full" | "bust";
  float?: boolean;
  /** Slide in from this side with the fade. Omit for no entrance. */
  enterFrom?: "left" | "right" | "bottom";
  /** Run the entrance on mount (heroes) instead of on scroll. */
  onMount?: boolean;
  delay?: number;
  priority?: boolean;
  /** next/image sizes for the rendered image (a bust renders the image at 1.8x the box). */
  sizes?: string;
  /** Overrides the roster alt. Pass "" when the mascot is decorative. */
  alt?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const c = crew[character];
  const bust = crop === "bust";

  const offset = enterFrom ? slide[enterFrom] : null;
  const motionProps =
    !offset || reduce
      ? {}
      : onMount
        ? {
            initial: { opacity: 0.01, x: offset.x ?? 0, y: offset.y ?? 0 },
            animate: { opacity: 1, x: 0, y: 0 },
            transition: { duration: DUR.slow, delay, ease: EASE_OUT },
          }
        : reveal(reduce, delay, { x: offset.x, y: offset.y ?? 0 });

  return (
    <motion.div {...motionProps} className={cn("relative", className)}>
      <div
        ref={ref}
        className={cn(
          "relative w-full",
          bust && "aspect-square overflow-hidden [border-radius:inherit]",
          float && inView && !reduce && "animate-float",
        )}
      >
        <Image
          src={c.image}
          alt={alt ?? c.alt}
          width={c.width}
          height={c.height}
          priority={priority}
          sizes={sizes ?? (bust ? "(min-width: 1024px) 360px, 280px" : "(min-width: 1024px) 40vw, 80vw")}
          className={cn(
            "select-none",
            bust
              ? "absolute left-1/2 top-[-3%] h-auto w-[180%] max-w-none -translate-x-1/2"
              : "h-auto w-full",
          )}
          draggable={false}
        />
      </div>
    </motion.div>
  );
}
