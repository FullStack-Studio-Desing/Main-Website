"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "@phosphor-icons/react";
import { hero } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";
import { GridTexture } from "@/components/brand/GridTexture";
import { HeroTypewriter } from "@/components/HeroTypewriter";
import { TechMarquee } from "@/components/graphics/TechMarquee";
import { enter } from "@/lib/motion";
import { crewGroup } from "@/data/crew";

/** Served from /public so the clip is available before it is mirrored to R2. */
const HERO_VIDEO = crewGroup.video;
const HERO_POSTER = crewGroup.poster;
/** White shape of the crew (the area it covers in every frame), same framing as the clip. */
const HERO_BACKING = "/brand/hero-crew-backing.webp";
/** Shared by the clip and its backing so they always line up. */
const CREW_SIZE =
  "block h-auto w-[285vw] max-w-none select-none sm:w-[128vw] lg:landscape:w-[min(138vw,2100px)] lg:landscape:shrink-0 lg:landscape:translate-y-[max(4rem,calc(min(38.4vw,584px)_-_100dvh_+_470px))]";
/** The clip plays once up to this point, then holds on that frame. */
const HERO_STOP_AT = 2.05;
/** Mouse still for this long over the hero pauses the clip again. */
const MOVE_IDLE_MS = 250;

export function Hero() {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Play from the start, then freeze at HERO_STOP_AT. Checks every frame where
  // supported (timeupdate alone fires ~4x/s and would overshoot).
  // After that, moving the mouse over the hero plays on from HERO_STOP_AT
  // (wrapping back to it at the end) and stopping the mouse pauses again.
  useEffect(() => {
    const video = videoRef.current;
    const section = sectionRef.current;
    if (!video || !section || reduce) return;

    let frame = 0;
    let held = false;
    let moving = false;
    let idle: ReturnType<typeof setTimeout> | undefined;

    const hold = () => {
      if (held) return;
      held = true;
      video.pause();
      video.currentTime = HERO_STOP_AT;
    };
    const check = () => {
      if (video.currentTime >= HERO_STOP_AT) hold();
      else if ("requestVideoFrameCallback" in video)
        frame = video.requestVideoFrameCallback(check);
    };

    const stop = () => {
      moving = false;
      clearTimeout(idle);
      if (held) video.pause();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !held) return;
      moving = true;
      clearTimeout(idle);
      idle = setTimeout(stop, MOVE_IDLE_MS);
      if (video.paused) void video.play().catch(() => {});
    };
    const onEnded = () => {
      if (!held) return;
      video.currentTime = HERO_STOP_AT;
      if (moving) void video.play().catch(() => {});
    };

    // Started here rather than with `autoPlay` so the markup is the same with
    // reduced motion (no hydration mismatch); reduced motion keeps the poster.
    if (video.paused && video.currentTime < HERO_STOP_AT) void video.play().catch(() => {});
    video.addEventListener("timeupdate", check);
    video.addEventListener("ended", onEnded);
    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", stop);
    check();
    return () => {
      clearTimeout(idle);
      video.removeEventListener("timeupdate", check);
      video.removeEventListener("ended", onEnded);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", stop);
      if (frame && "cancelVideoFrameCallback" in video)
        video.cancelVideoFrameCallback(frame);
    };
  }, [reduce]);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[100dvh] overflow-hidden bg-white text-ink lg:landscape:h-[100dvh]"
    >
      <GridTexture tone="light" />
      {/* Neon light behind the crew. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-[radial-gradient(ellipse_55%_60%_at_50%_85%,rgba(104,239,63,0.3),transparent_75%)]"
      />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-[980px] flex-col items-center justify-center px-6 pb-[80vw] pt-28 text-center sm:px-10 sm:pb-[42vw] sm:pt-32 sm:landscape:pb-[34vh] lg:landscape:h-full lg:landscape:justify-end lg:landscape:pb-[min(calc(min(38.4vw,584px)_-_4rem),calc(100dvh_-_440px))] lg:landscape:pt-28">
        <motion.h1
          {...enter(reduce, 0)}
          className="w-full shrink-0 font-display text-[11.3vw] uppercase leading-[0.88] tracking-[-0.03em] text-forest sm:text-[10vw] sm:landscape:w-max sm:landscape:max-w-[calc(100vw-1.5rem)] sm:landscape:text-[clamp(1.45rem,6.45vw,5.85rem)]"
        >
          <span className="block">{hero.headlineStart}</span>
          {/* Phones and portrait tablets: the rotating word gets its own line so the stack never reflows. */}
          <span className="block text-center sm:landscape:whitespace-nowrap">
            <span className="block whitespace-nowrap sm:landscape:inline">
              {hero.headlineBeforeWord}
            </span>{" "}
            <HeroTypewriter
              className="block whitespace-nowrap text-leaf sm:landscape:inline"
              phrases={hero.headlineRotations}
            />
          </span>
        </motion.h1>

        <motion.p
          {...enter(reduce, 0.1)}
          className="mt-6 max-w-[36rem] text-balance text-lg font-medium leading-snug text-body sm:mt-8 sm:max-w-[40rem] sm:text-2xl sm:landscape:mt-7 sm:landscape:max-w-[36rem] sm:landscape:text-xl lg:landscape:mt-3 lg:landscape:text-lg"
        >
          {hero.subheadline}{" "}
          <span className="text-ink">{hero.subheadlineEmphasis}</span>
        </motion.p>

        <motion.div
          {...enter(reduce, 0.18)}
          className="mt-8 grid w-full grid-cols-2 gap-3 sm:mt-9 sm:flex sm:w-auto sm:items-center sm:gap-4 lg:landscape:mt-4"
        >
          <Link
            href={hero.primaryHref}
            className={`${btnPrimary} group/btn h-14 w-full px-4 text-[17px] sm:w-auto sm:px-7 sm:portrait:min-w-[15rem]`}
          >
            {hero.primaryCta}
            <ArrowRight
              size={20}
              weight="bold"
              className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
              aria-hidden
            />
          </Link>
          <Link
            href={hero.secondaryHref}
            className="inline-flex h-14 w-full items-center justify-center rounded-action border border-ink/15 bg-white px-4 sm:px-7 text-[17px] font-medium text-ink transition-colors duration-200 hover:bg-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon active:scale-[0.99] sm:w-auto sm:portrait:min-w-[15rem]"
          >
            {hero.secondaryCta}
          </Link>
        </motion.div>

        <motion.div {...enter(reduce, 0.26)} className="-mx-6 mt-8 w-[calc(100%+3rem)] sm:-mx-10 sm:mt-10 sm:w-[calc(100%+5rem)] lg:landscape:hidden">
          <TechMarquee className="lg:portrait:translate-y-[100px]" />
        </motion.div>
      </div>

      {/*
        Landscape: the crew's visible height is ~38.4vw (capped at 584px) minus
        the 4rem nudge. On short screens the clip slides further down so the
        copy keeps ~440px above it, with ~30px of air before the ears.
        Multiply drops the clip's white backdrop so the grid and glow show; the
        white backing keeps them from tinting the crew itself.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex justify-center"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO_BACKING} alt="" width={2100} height={1156} className={CREW_SIZE} />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex justify-center mix-blend-multiply"
      >
        <video
          src={HERO_VIDEO}
          poster={HERO_POSTER}
          ref={videoRef}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          className={CREW_SIZE}
        />
      </div>
    </section>
  );
}
