import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { GridTexture } from "@/components/brand/GridTexture";
import { GlowBlob } from "@/components/brand/GlowBlob";

const tones = {
  white: "bg-white text-ink",
  paper: "bg-paper text-ink",
  forest: "bg-forest text-white",
} as const;

const widths = {
  default: "max-w-[1280px]",
  wide: "max-w-[1536px]",
  narrow: "max-w-[800px]",
} as const;

export type ChapterTone = keyof typeof tones;

/**
 * Section shell for the colour chapters (white, paper, forest). Handles the
 * vertical rhythm, the container and the optional grid texture and glow.
 * `full` makes it a 100dvh chapter with the content centred vertically.
 */
export function Chapter({
  tone,
  full = false,
  grid = false,
  glow,
  divider = false,
  width = "default",
  id,
  className,
  containerClassName,
  children,
}: {
  tone: ChapterTone;
  full?: boolean;
  grid?: boolean;
  glow?: "left" | "right" | "center";
  divider?: boolean;
  width?: keyof typeof widths;
  id?: string;
  className?: string;
  containerClassName?: string;
  children: ReactNode;
}) {
  const dark = tone === "forest";

  return (
    <section
      id={id}
      className={cn(
        "relative overflow-hidden py-20 sm:py-24 lg:py-32",
        tones[tone],
        full && "flex min-h-[100dvh] items-center",
        divider && (dark ? "border-t border-white/10" : "border-t border-rule"),
        id && "scroll-mt-24",
        className,
      )}
    >
      {grid && <GridTexture tone={dark ? "dark" : "light"} />}
      {glow && (
        <GlowBlob position={glow} color={dark ? "bg-neon/15" : "bg-neon/20"} />
      )}
      <div
        className={cn(
          "relative mx-auto w-full px-6 sm:px-10",
          widths[width],
          containerClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}
