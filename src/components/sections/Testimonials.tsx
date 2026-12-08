"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { testimonials, testimonialsSection } from "@/data/site-copy";
import { StickerQuote } from "@/components/graphics/BrandStickers";
import { reveal } from "@/lib/motion";

function TestimonialCard({
  item,
  tone,
  copy = false,
}: {
  item: (typeof testimonials)[number];
  tone: "mint" | "neon";
  /** The second half of the marquee loop: hidden from assistive tech. */
  copy?: boolean;
}) {
  return (
    <figure
      aria-hidden={copy || undefined}
      className="flex w-[min(85vw,360px)] shrink-0 snap-start flex-col rounded-shell bg-white p-7 shadow-culture-card sm:w-[380px] sm:p-8">
      <StickerQuote className="h-9 w-11" tone={tone} />
      <blockquote className="mt-5 flex-1 text-xl font-medium leading-8 tracking-[-0.01em] text-ink">
        &ldquo;{item.quote}&rdquo;
      </blockquote>
      <figcaption className="mt-8 flex items-center gap-3 border-t border-rule pt-5">
        <span
          aria-hidden
          className="relative inline-block h-10 w-10 shrink-0 overflow-hidden rounded-full bg-fog ring-2 ring-white"
        >
          {/* Plain img avoids next/image fill quirks in tiny circular crops */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.avatar}
            alt=""
            width={40}
            height={40}
            className="h-full w-full rounded-full object-cover"
            draggable={false}
          />
        </span>
        <span className="min-h-[3.25rem] min-w-0 flex-1">
          <span className="block truncate text-base font-medium leading-6 text-ink">
            {item.author}
          </span>
          <span className="mt-0.5 block truncate text-base leading-6 text-ink/80">
            {item.role}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export function Testimonials() {
  const reduce = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  // The loop only runs while the row is on screen.
  const inView = useInView(trackRef, { amount: 0.1 });
  // Phones (and reduced motion) get a swipeable row instead of the loop: a
  // quote sliding past an 85vw card cannot be read.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const loop = wide && !reduce;
  const row = loop ? [...testimonials, ...testimonials] : testimonials;

  return (
    <section
      id="testimonials"
      className="scroll-mt-24 bg-paper py-24 lg:py-32"
      aria-labelledby="testimonials-heading"
    >
      <div className="mx-auto max-w-[1536px] px-6 sm:px-10">
        <motion.div {...reveal(reduce)} className="mx-auto max-w-[800px] text-center">
          <h2
            id="testimonials-heading"
            className="text-balance font-display text-[36px] uppercase leading-[0.95] tracking-[-0.0143em] text-ink sm:text-[48px] lg:text-[56px] lg:leading-[48px]"
          >
            {testimonialsSection.headline}{" "}
            <span className="text-leaf">
              {testimonialsSection.headlineEmphasis}
            </span>
          </h2>
          <p className="mx-auto mt-6 max-w-[560px] text-pretty text-lg font-medium leading-snug text-ink sm:text-xl">
            {testimonialsSection.intro}
          </p>
        </motion.div>

        <div
          ref={trackRef}
          role="region"
          aria-label="Client testimonials"
          className={`relative mt-12 sm:mt-16 lg:mt-20 ${
            loop
              ? "overflow-hidden"
              : "-mx-6 snap-x snap-mandatory scroll-px-6 overflow-x-auto overflow-y-hidden overscroll-x-contain px-6 py-4 [scrollbar-width:none] sm:-mx-10 sm:scroll-px-10 sm:px-10 [&::-webkit-scrollbar]:hidden"
          }`}
        >
          {loop && (
            <>
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-paper to-transparent sm:w-12"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-paper to-transparent sm:w-12"
              />
            </>
          )}
          <div
            className={`flex w-max gap-4 sm:gap-8 ${
              !loop ? "" : "animate-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]"
            }`}
            style={
              !loop
                ? undefined
                : { animationDuration: "55s", animationPlayState: inView ? undefined : "paused" }
            }
          >
            {row.map((item, i) => (
              <TestimonialCard
                key={`${item.author}-${i}`}
                item={item}
                tone={i % 2 === 1 ? "neon" : "mint"}
                copy={i >= testimonials.length}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
