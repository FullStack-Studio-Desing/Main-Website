"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Code } from "@phosphor-icons/react";
import { platforms } from "@/data/site-copy";
import { mediaUrl } from "@/lib/media";
import { reveal } from "@/lib/motion";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { CheckList } from "@/components/brand/CheckList";
import { CtaPair } from "@/components/brand/CtaPair";

type Platform = (typeof platforms)[number];

/**
 * Mascot clip for a spotlight. Plays once each time the section scrolls into
 * view (from the start) and rests on its last frame; reduced motion keeps the
 * poster frame. Multiply blend melts its near-white
 * background into the white section.
 */
function SpotlightVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (inView && !reduce) {
      video.currentTime = 0;
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [inView, reduce]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      playsInline
      preload="metadata"
      disablePictureInPicture
      role="img"
      aria-label={label}
      width={544}
      height={544}
      className="block aspect-square h-auto w-full select-none mix-blend-multiply"
    />
  );
}

function Spotlight({ platform, flip }: { platform: Platform; flip: boolean }) {
  const reduce = useReducedMotion();
  const media: Platform & { video?: string; videoPoster?: string } = platform;

  return (
    <section
      id={platform.id}
      className="scroll-mt-24 overflow-hidden bg-white py-20 sm:py-24 lg:py-32"
    >
      <div
        className={`mx-auto grid max-w-[1280px] items-center gap-10 px-6 sm:px-10 lg:gap-12 xl:gap-20 ${
          flip ? "lg:grid-cols-[6fr_5fr]" : "lg:grid-cols-[5fr_6fr]"
        }`}
      >
        {/* Character. Its white backdrop melts into the section; on desktop it runs
            1.8x the column width and bleeds into the gutters. */}
        <motion.div
          {...reveal(reduce, 0, { x: flip ? 32 : -32 })}
          className={`mx-auto w-full max-w-[300px] sm:max-w-[400px] lg:-mx-[40%] lg:w-[180%] lg:max-w-none ${
            flip ? "lg:order-2" : ""
          }`}
        >
          {/* Every spotlight has a clip today; the still covers any added without one. */}
          {media.video ? (
            <SpotlightVideo src={media.video} poster={media.videoPoster} label={platform.imageAlt} />
          ) : (
            <Image
              src={platform.image}
              alt={platform.imageAlt}
              width={1024}
              height={1024}
              sizes="(min-width: 1024px) 940px, (min-width: 640px) 400px, 300px"
              className="h-auto w-full select-none"
            />
          )}
        </motion.div>

        <div className={`relative z-10 ${flip ? "lg:order-1" : ""}`}>
          <Eyebrow
            logo={platform.logo ? mediaUrl(platform.logo) : undefined}
            icon={<Code size={20} weight="bold" style={{ color: platform.accent }} aria-hidden />}
            delay={0.05}
          >
            {platform.eyebrow}
          </Eyebrow>

          <DisplayHeading
            emphasis={platform.headlineEmphasis}
            accent={platform.accent}
            delay={0.1}
            className="mt-6 text-[min(48px,12.5vw)] lg:text-[64px] xl:text-[84px]"
          >
            {platform.headline}
          </DisplayHeading>

          <motion.p
            {...reveal(reduce, 0.15)}
            className="mt-6 max-w-[34rem] text-xl leading-snug text-body sm:text-2xl"
          >
            {platform.intro}
          </motion.p>

          <CheckList items={platform.items} accent={platform.accent} delay={0.2} className="mt-10" />

          <CtaPair
            primary={{ label: platform.cta, href: platform.ctaHref }}
            secondary={{ label: platform.secondaryCta, href: platform.secondaryHref }}
            stack
            delay={0.4}
            className="mt-10"
          />
        </div>
      </div>
    </section>
  );
}

type PlatformId = Platform["id"];

/**
 * One platform spotlight. The homepage interleaves them with other sections;
 * the image side alternates by the platform's position in the list.
 */
export function PlatformSpotlight({ id }: { id: PlatformId }) {
  const i = platforms.findIndex((p) => p.id === id);
  if (i < 0) return null;
  return <Spotlight platform={platforms[i]!} flip={i % 2 === 1} />;
}
