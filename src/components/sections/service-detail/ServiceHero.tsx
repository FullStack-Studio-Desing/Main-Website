"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import type { Service } from "@/data/site-copy";
import type { ServiceCrew } from "@/data/service-crew";
import { crewGroup } from "@/data/crew";
import { enter } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { serviceIcons } from "@/components/graphics/serviceIcons";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { BrandLogoRow } from "@/components/graphics/BrandLogoRow";
import { StickerBurst } from "@/components/graphics/BrandStickers";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { serviceChannels } from "@/data/services-index";
import { ServiceChips } from "@/components/sections/services-index/ServiceChips";
import { CtaPair } from "@/components/brand/CtaPair";
import { onLight } from "./shared";

type HeroProps = { service: Service; crew: ServiceCrew; intro: string };

/**
 * Eyebrow, headline, intro, CTAs and logos; shared by both hero layouts.
 * Centred on phones and portrait tablets (like the homepage hero). `split`
 * moves it left once the hero goes side by side (landscape from lg).
 */
function HeroCopy({
  service,
  crew,
  intro,
  split,
}: HeroProps & { split: boolean }) {
  const reduce = useReducedMotion();
  const Glyph = serviceIcons[service.icon];

  return (
    <>
      <Eyebrow
        entrance="enter"
        icon={<Glyph size={20} weight="duotone" style={{ color: onLight(crew.accent) }} aria-hidden />}
        className={cn("justify-center", split && "lg:landscape:justify-start")}
      >
        {service.category} &middot; {service.shortLabel}
      </Eyebrow>

      <motion.h1
        {...enter(reduce, 0.05)}
        className={cn(
          "mt-6 font-display uppercase tracking-[-0.025em] text-forest [text-wrap:balance]",
          "text-[10.6vw] sm:text-[8.4vw] lg:portrait:text-[min(8vw,84px)]",
          split
            ? "lg:landscape:text-[min(5.1vw,8.4dvh,76px)]"
            : "lg:landscape:text-[min(5.2vw,7.8dvh,80px)]",
          "leading-[0.9]",
        )}
      >
        {service.page.headline}{" "}
        <span style={{ color: onLight(crew.accent) }}>{service.page.headlineEmphasis}</span>
      </motion.h1>

      <motion.p
        {...enter(reduce, 0.1)}
        className={cn(
          "mx-auto mt-5 max-w-[32rem] text-xl leading-snug text-body [text-wrap:pretty] sm:text-2xl lg:landscape:mt-6",
          split && "lg:landscape:mx-0",
        )}
      >
        {intro}
      </motion.p>

      <CtaPair
        entrance="enter"
        delay={0.16}
        primary={{ label: "Book a call", href: "/contact" }}
        secondary={{ label: "See pricing", href: "/#pricing" }}
        className={cn(
          "mt-7 sm:mt-8 sm:justify-center lg:landscape:mt-9",
          split && "lg:landscape:justify-start",
        )}
      />

      {crew.logos.length > 0 ? (
        <BrandLogoRow
          entrance="enter"
          delay={0.24}
          label="Works with"
          logos={crew.logos}
          align="start"
          className={cn(
            "mt-7 gap-x-7 sm:mt-8 sm:justify-center",
            split ? "lg:landscape:mt-10 lg:landscape:justify-start" : "lg:landscape:mt-7",
          )}
        />
      ) : serviceChannels[service.slug] ? (
        <motion.div
          {...enter(reduce, 0.24)}
          className={cn(
            "mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:mt-8",
            split ? "lg:landscape:mt-10 lg:landscape:justify-start" : "lg:landscape:mt-7",
          )}
        >
          <span className="basis-full text-center text-sm font-semibold uppercase tracking-[0.16em] text-soft sm:basis-auto">
            {serviceChannels[service.slug]?.label}
          </span>
          <ServiceChips slug={service.slug} accent={onLight(crew.accent)} size="md" className="justify-center" />
        </motion.div>
      ) : null}
    </>
  );
}

/**
 * One crew member. Phones and portrait tablets: the character rises from the
 * bottom of the hero, cropped at the waist. Landscape from lg: full body,
 * sized to the viewport height and standing on the hero's bottom edge, to the
 * right of the copy (the platform spotlight bleed).
 */
function SoloHero({ service, crew, intro }: HeroProps) {
  const ref = useRef<HTMLElement>(null);
  // Only bob while the hero has the screen, so it never loops alongside the
  // before/after card below it.
  const owned = useInView(ref, { amount: 0.6 });
  const mascot = crew.mascot === "group" ? "otter" : crew.mascot;
  // Sized to leave the header band clear above the ears (~100px), and
  // nudged 2.5% below the bottom edge, where the square has empty margin
  // under the shoes.
  const m = { "--m": "min(calc(100dvh - 104px), 62vw, 960px)" } as CSSProperties;

  return (
    <section
      ref={ref}
      data-hero
      style={m}
      className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-white text-ink lg:landscape:block lg:landscape:h-[100dvh] lg:landscape:min-h-[620px]"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center px-6 pb-6 pt-24 text-center sm:px-10 sm:pb-8 sm:pt-36 sm:portrait:flex-none sm:portrait:pt-40 lg:landscape:h-full lg:landscape:pb-6 lg:landscape:pt-24 lg:landscape:text-left">
        <div className="mx-auto max-w-[680px] lg:landscape:mx-0 lg:landscape:max-w-[min(640px,calc(50vw_+_1rem))]">
          <HeroCopy service={service} crew={crew} intro={intro} split />
        </div>
      </div>

      {/* Portrait tablets: the mascot takes all the height the copy leaves,
          standing from the top of its box and cropped by the hero's bottom
          edge, so there is no dead white band above the copy. */}
      <div className="relative mx-auto aspect-[1/0.6] w-[min(100%,440px)] shrink-0 overflow-hidden sm:aspect-[1/0.72] sm:w-[min(78vw,620px)] sm:portrait:aspect-auto sm:portrait:min-h-[340px] sm:portrait:w-full sm:portrait:flex-1 lg:landscape:absolute lg:landscape:bottom-[calc(var(--m)*-0.025)] lg:landscape:left-[calc(50%_+_min(24vw,330px)_-_var(--m)/2)] lg:landscape:aspect-square lg:landscape:w-[var(--m)] lg:landscape:overflow-visible">
        <StickerBurst
          tone="neon"
          className="absolute right-[24%] top-[6%] z-10 hidden h-12 w-12 lg:landscape:block"
        />
        <div className="sm:portrait:absolute sm:portrait:left-1/2 sm:portrait:top-0 sm:portrait:w-[min(88vw,800px)] sm:portrait:-translate-x-1/2">
          <CrewMascot
            character={mascot}
            pose={crew.pose}
            enterFrom="right"
            onMount
            delay={0.12}
            priority
            float={owned}
            sizes="(orientation: landscape) and (min-width: 1024px) min(100vh, 960px), (orientation: portrait) and (min-width: 640px) 800px, (min-width: 640px) 620px, 440px"
            className="w-full"
          />
        </div>
      </div>
    </section>
  );
}

/**
 * The whole crew. Copy centred like the homepage hero, with the group standing
 * along the bottom edge (phones see the middle two characters).
 */
function CrewHero({ service, crew, intro }: HeroProps) {
  const reduce = useReducedMotion();

  return (
    <section
      data-hero
      className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-white text-ink"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-[1040px] flex-1 flex-col justify-center px-6 pb-6 pt-24 text-center sm:px-10 sm:pt-36 lg:landscape:pt-24">
        <HeroCopy service={service} crew={crew} intro={intro} split={false} />
      </div>

      {/* The crew fills the bottom ~52% of the poster (heads at ~49%). */}
      <motion.div
        {...enter(reduce, 0.2, { y: 40 })}
        className="relative h-[clamp(216px,calc(100dvh_-_590px),82vw)] w-full shrink-0 overflow-hidden sm:portrait:h-[37vw] sm:landscape:h-[clamp(240px,calc(100dvh_-_600px),min(440px,34vw))] lg:landscape:h-[clamp(190px,calc(100dvh_-_560px),min(440px,34vw))]"
        aria-hidden
      >
        <Image
          src={crewGroup.poster}
          alt=""
          width={crewGroup.posterWidth}
          height={crewGroup.posterHeight}
          priority
          sizes="(orientation: landscape) and (min-width: 640px) 1600px, (min-width: 640px) 128vw, 285vw"
          className={cn(
            "absolute left-1/2 max-w-none -translate-x-1/2 select-none",
            // Portrait: sized by width and hung from the heads. Phones see the
            // middle two (285vw, like the homepage); tablets see all four.
            "top-[-73.5vw] h-auto w-[285vw] sm:portrait:top-[-33vw] sm:portrait:w-[128vw]",
            // Landscape: sized by the strip height, standing on its bottom edge.
            "sm:landscape:bottom-0 sm:landscape:top-auto sm:landscape:h-[192%] sm:landscape:w-auto",
          )}
          draggable={false}
        />
      </motion.div>
    </section>
  );
}

export function ServiceHero(props: HeroProps) {
  return props.crew.mascot === "group" ? <CrewHero {...props} /> : <SoloHero {...props} />;
}
