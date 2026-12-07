import { cn } from "@/lib/utils";

/**
 * Faint 56px grid that fades out toward the edges (radial mask). Absolutely
 * fills its nearest positioned parent. Lines are white, so it reads on forest;
 * pass `tone="light"` for ink lines on white or paper.
 */
export function GridTexture({
  tone = "dark",
  className,
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]",
        tone === "dark"
          ? "opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)]"
          : "opacity-[0.06] [background-image:linear-gradient(to_right,#273f2b_1px,transparent_1px),linear-gradient(to_bottom,#273f2b_1px,transparent_1px)]",
        className,
      )}
    />
  );
}
