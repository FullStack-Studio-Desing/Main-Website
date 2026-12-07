"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { crewGroup } from "@/data/crew";
import { enter, reveal } from "@/lib/motion";

/**
 * The whole crew in a row (group poster, or the hero clip with the poster as
 * its first frame), as a bottom-anchored strip. Place it at the bottom of a
 * `relative` section, e.g. `className="absolute inset-x-0 bottom-0"`.
 *
 * `cropCenter`: on phones the strip runs 285vw wide and centred, so only the
 * middle two characters show (as on the homepage hero); full width from sm.
 * `trim`: poster only, crops the empty white top half so the strip hugs the crew.
 */
export function CrewLineup({
  video = false,
  cropCenter = false,
  trim = false,
  onMount = false,
  delay = 0,
  priority = false,
  className,
  mediaClassName,
}: {
  video?: boolean;
  cropCenter?: boolean;
  trim?: boolean;
  /** Rise in on mount (heroes) instead of on scroll. */
  onMount?: boolean;
  delay?: number;
  priority?: boolean;
  className?: string;
  /** Extra classes for the media width, e.g. "lg:w-[min(120vw,1900px)]". */
  mediaClassName?: string;
}) {
  const reduce = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = videoRef.current;
    if (v && !reduce) void v.play().catch(() => {});
  }, [reduce]);
  const rise = onMount
    ? enter(reduce, delay, { y: 40 })
    : reveal(reduce, delay, { y: 40, amount: 0.2 });
  const width = cn(
    "max-w-none shrink-0",
    cropCenter ? "w-[285vw] sm:w-full" : "w-full",
    mediaClassName,
  );
  const sizes = cropCenter ? "(min-width: 640px) 100vw, 285vw" : "100vw";

  return (
    <div
      aria-hidden={video || undefined}
      className={cn("pointer-events-none flex justify-center overflow-hidden", className)}
    >
      <motion.div {...rise} className={width}>
        {video ? (
          <video
            src={crewGroup.video}
            poster={crewGroup.poster}
            muted
            playsInline
            // Played from an effect, not `autoPlay`, so the markup matches
            // with reduced motion (which keeps the poster).
            ref={videoRef}
            preload="auto"
            disablePictureInPicture
            width={crewGroup.posterWidth}
            height={crewGroup.posterHeight}
            className="block h-auto w-full select-none"
          />
        ) : trim ? (
          // Keep the bottom ~52% of the poster, where the crew stands.
          <div className="relative aspect-[1600/460] w-full overflow-hidden">
            <Image
              src={crewGroup.poster}
              alt={crewGroup.alt}
              width={crewGroup.posterWidth}
              height={crewGroup.posterHeight}
              sizes={sizes}
              priority={priority}
              className="absolute inset-x-0 bottom-0 h-auto w-full select-none"
              draggable={false}
            />
          </div>
        ) : (
          <Image
            src={crewGroup.poster}
            alt={crewGroup.alt}
            width={crewGroup.posterWidth}
            height={crewGroup.posterHeight}
            sizes={sizes}
            priority={priority}
            className="block h-auto w-full select-none"
            draggable={false}
          />
        )}
      </motion.div>
    </div>
  );
}
