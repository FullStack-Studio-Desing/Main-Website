"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "@phosphor-icons/react";
import { hero } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";
import { HeroTypewriter } from "@/components/HeroTypewriter";
import { TechMarquee } from "@/components/graphics/TechMarquee";

const ease = [0.16, 1, 0.3, 1] as const;

/** Served from /public so the clip is available before it is mirrored to R2. */
const HERO_VIDEO = "/videos/hero-crew.mp4?v=2";
const HERO_POSTER = "/images/hero-crew-poster.jpg";
/** Shown whenever the clip is paused. Same 2100×1156 frame as the video so the swap lines up. */
const HERO_STILL = "/images/hero-crew-still.jpg";
/** The clip plays once up to this point, then holds on that frame. */
const HERO_STOP_AT = 2.05;
/** Mouse still for this long over the hero pauses the clip again. */
const MOVE_IDLE_MS = 250;

export function Hero() {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(false);

  // Play from the start, then freeze at HERO_STOP_AT. Checks every frame where
  // supported (timeupdate alone fires ~4x/s and would overshoot).
  // After that, moving the mouse over the hero plays on from HERO_STOP_AT
  // (wrapping back to it at the end) and stopping the mouse pauses again.
  // While paused, the HERO_STILL picture sits over the clip.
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
      setStill(true);
    };
    const check = () => {
      if (video.currentTime >= HERO_STOP_AT) hold();
      else if ("requestVideoFrameCallback" in video)
        frame = video.requestVideoFrameCallback(check);
    };

    const stop = () => {
      moving = false;
      clearTimeout(idle);
      if (!held) return;
      video.pause();
      setStill(true);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !held) return;
      moving = true;
      clearTimeout(idle);
      idle = setTimeout(stop, MOVE_IDLE_MS);
      if (video.paused) void video.play().catch(() => {});
      setStill(false);
    };
    const onEnded = () => {
      if (!held) return;
      video.currentTime = HERO_STOP_AT;
      if (moving) void video.play().catch(() => {});
      else setStill(true);
    };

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

  const enter = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0.01, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease },
        };

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[100dvh] overflow-hidden bg-white text-ink lg:landscape:h-[100dvh]"
    >
      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-[980px] flex-col items-center justify-center px-6 pb-[80vw] pt-28 text-center sm:px-10 sm:pb-[42vw] sm:pt-32 sm:landscape:pb-[34vh] lg:landscape:h-full lg:landscape:justify-end lg:landscape:pb-[min(calc(min(38.4vw,584px)_-_4rem),calc(100dvh_-_440px))] lg:landscape:pt-28">
        <motion.h1
          {...enter(0)}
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
          {...enter(0.1)}
          className="mt-6 max-w-[36rem] text-balance text-lg font-medium leading-snug text-body sm:mt-8 sm:max-w-[40rem] sm:text-2xl sm:landscape:mt-7 sm:landscape:max-w-[36rem] sm:landscape:text-xl lg:landscape:mt-3 lg:landscape:text-lg"
        >
          {hero.subheadline}{" "}
          <span className="text-ink">{hero.subheadlineEmphasis}</span>
        </motion.p>

        <motion.div
          {...enter(0.18)}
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

        <motion.div {...enter(0.26)} className="-mx-6 mt-8 w-[calc(100%+3rem)] sm:-mx-10 sm:mt-10 sm:w-[calc(100%+5rem)] lg:landscape:hidden">
          <TechMarquee className="lg:portrait:translate-y-[100px]" />
        </motion.div>
      </div>

      {/*
        Landscape: the crew's visible height is ~38.4vw (capped at 584px) minus
        the 4rem nudge. On short screens the clip slides further down so the
        copy keeps ~440px above it, with ~30px of air before the ears.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex justify-center"
      >
        <div className="relative w-[285vw] max-w-none shrink-0 select-none sm:w-[128vw] lg:landscape:w-[min(138vw,2100px)] lg:landscape:translate-y-[max(4rem,calc(min(38.4vw,584px)_-_100dvh_+_470px))]">
          <video
            src={HERO_VIDEO}
            poster={HERO_POSTER}
            ref={videoRef}
            muted
            playsInline
            autoPlay={!reduce}
            preload={reduce ? "metadata" : "auto"}
            disablePictureInPicture
            className="block h-auto w-full"
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- must match the video box exactly */}
          <img
            src={HERO_STILL}
            alt=""
            width={2100}
            height={1156}
            decoding="async"
            className={`absolute inset-0 h-full w-full transition-opacity duration-150 ${
              still || reduce ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>
      </div>
    </section>
  );
}
