/**
 * Shared motion vocabulary for the marketing site. Every entrance uses the
 * same ease-out curve; helpers return `{}` under reduced motion so the element
 * renders in its final state with no animation.
 */

/** Fast start, long soft landing. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Durations in seconds. `count` is the count-up / looping compare tween. */
export const DUR = { fast: 0.22, base: 0.55, slow: 0.7, count: 1.8 } as const;

/** Delay between siblings in a staggered list. */
export const STAGGER = 0.05;

type Reduce = boolean | null;

/** Mount entrance for heroes (runs on load, not on scroll). Spread into a motion element. */
export function enter(
  reduce: Reduce,
  delay = 0,
  opts?: { y?: number; duration?: number },
) {
  if (reduce) return {};
  return {
    initial: { opacity: 0.01, y: opts?.y ?? 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: opts?.duration ?? DUR.slow, delay, ease: EASE_OUT },
  };
}

/** Fade-up once the element scrolls into view. Spread into a motion element. */
export function reveal(
  reduce: Reduce,
  delay = 0,
  opts?: { x?: number; y?: number; amount?: number; duration?: number },
) {
  if (reduce) return {};
  const x = opts?.x;
  return {
    initial: { opacity: 0, y: opts?.y ?? 24, ...(x === undefined ? {} : { x }) },
    whileInView: { opacity: 1, y: 0, ...(x === undefined ? {} : { x: 0 }) },
    viewport: { once: true, amount: opts?.amount ?? 0.25 },
    transition: { duration: opts?.duration ?? DUR.slow, delay, ease: EASE_OUT },
  };
}

/** How a brand primitive comes in: on scroll, on mount (heroes) or not at all. */
export type Entrance = "reveal" | "enter" | "none";

/** Picks `reveal`, `enter` or nothing for primitives that take an `entrance` prop. */
export function entrance(kind: Entrance, reduce: Reduce, delay = 0) {
  if (kind === "reveal") return reveal(reduce, delay);
  if (kind === "enter") return enter(reduce, delay);
  return {};
}
