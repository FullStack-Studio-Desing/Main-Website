import { cn } from "@/lib/utils";

const positions = {
  /** Fills its parent and spills 40px past it (the glow behind the audit report). */
  fill: "-inset-10",
  left: "left-[-12%] top-1/2 h-[min(620px,90vw)] w-[min(620px,90vw)] -translate-y-1/2",
  right: "right-[-12%] top-1/2 h-[min(620px,90vw)] w-[min(620px,90vw)] -translate-y-1/2",
  center: "left-1/2 top-1/2 h-[min(720px,100vw)] w-[min(720px,100vw)] -translate-x-1/2 -translate-y-1/2",
} as const;

/**
 * Soft neon blur behind a featured object. Absolutely positioned: put it inside
 * a `relative` parent, before the content it sits behind.
 */
export function GlowBlob({
  position = "fill",
  color = "bg-neon/20",
  className,
}: {
  position?: keyof typeof positions;
  /** Tailwind background class for the blob colour. */
  color?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute rounded-full blur-[90px]",
        positions[position],
        color,
        className,
      )}
    />
  );
}
