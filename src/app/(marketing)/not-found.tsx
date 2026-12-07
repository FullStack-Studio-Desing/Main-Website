"use client";

import { motion, useReducedMotion } from "framer-motion";
import { enter } from "@/lib/motion";
import { CtaPair } from "@/components/brand/CtaPair";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { GridTexture } from "@/components/brand/GridTexture";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { StickerBurst, StickerPill } from "@/components/graphics/BrandStickers";

export default function MarketingNotFound() {
  const reduce = useReducedMotion();

  return (
    <main>
      <section
        data-hero
        className="relative flex min-h-[100dvh] items-center overflow-hidden bg-white px-6 pb-16 pt-24 text-center sm:px-10 sm:pt-28"
      >
        <GridTexture tone="light" />
        <div className="relative mx-auto flex w-full max-w-[980px] flex-col items-center">
          <div className="relative w-[200px] sm:w-[260px] lg:w-[300px] sm:[@media(max-height:820px)]:w-[210px]">
            <CrewMascot
              character="otter"
              float
              enterFrom="bottom"
              onMount
              priority
              alt=""
              sizes="(min-width: 1024px) 300px, (min-width: 640px) 260px, 200px"
              className="mix-blend-multiply"
            />
            <StickerBurst
              tone="neon"
              className="pointer-events-none absolute -right-4 top-[14%] h-10 w-10 sm:-right-8 sm:h-12 sm:w-12"
            />
            <StickerPill
              tone="paper"
              className="pointer-events-none absolute -left-10 top-[30%] -rotate-6 sm:-left-16"
            >
              Error 404
            </StickerPill>
          </div>

          {/* A single two-step glitch shift on mount, then still. */}
          <motion.div
            initial={false}
            animate={reduce ? undefined : { x: [0, -4, 4, -4, 4, 0] }}
            transition={{ duration: 0.32, delay: 0.6, ease: "linear" }}
            className="mt-6 sm:mt-8"
          >
            <DisplayHeading
              as="h1"
              entrance="enter"
              delay={0.1}
              emphasis={
                <>
                  <br />
                  not exist
                </>
              }
              className="text-[12.5vw] leading-[0.88] tracking-[-0.03em] sm:text-[80px] lg:text-[96px] sm:[@media(max-height:820px)]:text-[72px]"
            >
              This page does
            </DisplayHeading>
          </motion.div>
          <motion.p
            {...enter(reduce, 0.18)}
            className="mt-5 max-w-[30rem] text-balance text-lg font-medium leading-snug text-body sm:text-2xl"
          >
            It may have moved in our latest redesign.
          </motion.p>
          <CtaPair
            entrance="enter"
            delay={0.24}
            align="center"
            primary={{ label: "Back to home", href: "/" }}
            secondary={{ label: "See services", href: "/services" }}
            className="mt-9 w-full sm:w-auto"
          />
        </div>
      </section>
    </main>
  );
}
