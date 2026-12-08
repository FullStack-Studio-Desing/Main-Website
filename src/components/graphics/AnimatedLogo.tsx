"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LOGO_DARK, LOGO_LIGHT } from "@/components/graphics/logo-markup";

/** The build-in animation runs ~2.1s (the dot pops last); then a 5s rest. */
const CYCLE_MS = 2100 + 5000;

/**
 * Animated wordmark that replays every CYCLE_MS. Both colourways stay mounted
 * and cross-fade on `onDark`, so a header colour change never restarts the
 * animation mid-cycle. Restarting = remounting the SVGs via `key`. Pauses
 * while the tab is hidden; reduced motion shows the static, finished logo.
 */
export function AnimatedLogo({ onDark, className }: { onDark: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setCycle((c) => c + 1);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [reduce]);

  return (
    <span className={cn("relative block aspect-[506/92]", className)} role="img" aria-label="FullStack Studio">
      {(
        [
          [LOGO_LIGHT, !onDark],
          [LOGO_DARK, onDark],
        ] as const
      ).map(([markup, shown], i) => (
        <svg
          key={`${i}-${cycle}`}
          viewBox="0 0 506 92"
          aria-hidden
          className={cn(
            "absolute inset-0 h-full w-full transition-opacity duration-300",
            shown ? "opacity-100" : "opacity-0",
          )}
          dangerouslySetInnerHTML={{ __html: markup }}
        />
      ))}
    </span>
  );
}
