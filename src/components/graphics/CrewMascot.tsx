"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { crew, crewPoses, type CrewId, type CrewPoseId } from "@/data/crew";
import { DUR, EASE_OUT, reveal } from "@/lib/motion";

const slide: Record<"left" | "right" | "bottom", { x?: number; y?: number }> = {
  left: { x: -32 },
  right: { x: 32 },
  bottom: { y: 40 },
};

/** Image placement per crop: the box aspect and how the 1024 still sits in it. */
const crops = {
  full: { box: "", img: "h-auto w-full" },
  /** Head and shoulders, square box. */
  bust: {
    box: "aspect-square overflow-hidden [border-radius:inherit]",
    img: "absolute left-1/2 top-[-3%] h-auto w-[180%] max-w-none -translate-x-1/2",
  },
  /** Head to hoodie hem, slightly wider than tall. */
  waist: {
    box: "aspect-[10/9] overflow-hidden [border-radius:inherit]",
    img: "absolute left-1/2 top-[-4%] h-auto w-[140%] max-w-none -translate-x-1/2",
  },
} as const;

/**
 * One crew character. `full` shows the whole body (square box); `bust` crops
 * to head and shoulders in a square box; `waist` crops head to waist. Size it
 * with `className` (width); the box keeps its aspect ratio, so nothing shifts
 * while it loads. `float` adds a gentle idle bob that only runs while the
 * mascot is on screen. `blend` multiplies the white JPG background away so the
 * character sits cleanly on paper or tinted light chapters (not on forest).
 */
export function CrewMascot({
  character,
  pose,
  crop = "full",
  float = false,
  enterFrom,
  onMount = false,
  delay = 0,
  priority = false,
  sizes,
  alt,
  blend = false,
  className,
  style,
}: {
  character: CrewId;
  /** Swap the standing still for an alternate pose of this character (`crewPoses`). */
  pose?: CrewPoseId;
  crop?: keyof typeof crops;
  float?: boolean;
  /** Slide in from this side with the fade. Omit for no entrance. */
  enterFrom?: "left" | "right" | "bottom";
  /** Run the entrance on mount (heroes) instead of on scroll. */
  onMount?: boolean;
  delay?: number;
  priority?: boolean;
  /** next/image sizes for the rendered image (bust renders it at 1.8x the box, waist at 1.4x). */
  sizes?: string;
  /** Overrides the roster alt. Pass "" when the mascot is decorative. */
  alt?: string;
  /** Apply mix-blend-multiply (light chapters only). */
  blend?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const c = crew[character];
  const p = pose ? crewPoses[pose] : null;
  const cropCfg = crops[crop];
  const cropped = crop !== "full";

  const offset = enterFrom ? slide[enterFrom] : null;
  const motionProps =
    !offset
      ? {}
      : onMount
        ? {
            // Same initial with reduced motion (hydration), then instant.
            initial: { opacity: 0.01, x: offset.x ?? 0, y: offset.y ?? 0 },
            animate: { opacity: 1, x: 0, y: 0 },
            transition: reduce ? { duration: 0 } : { duration: DUR.slow, delay, ease: EASE_OUT },
          }
        : reveal(reduce, delay, { x: offset.x, y: offset.y ?? 0 });

  return (
    <motion.div
      {...motionProps}
      style={style}
      className={cn("relative", blend && "mix-blend-multiply", className)}
    >
      <div
        ref={ref}
        className={cn(
          "relative w-full",
          cropCfg.box,
          float && inView && !reduce && "animate-float",
        )}
      >
        <Image
          src={p?.image ?? c.image}
          alt={alt ?? p?.alt ?? c.alt}
          width={c.width}
          height={c.height}
          priority={priority}
          sizes={sizes ?? (cropped ? "(min-width: 1024px) 360px, 280px" : "(min-width: 1024px) 40vw, 80vw")}
          className={cn("select-none", cropCfg.img)}
          draggable={false}
        />
      </div>
    </motion.div>
  );
}
