"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChatCircleDots, Question, Tag } from "@phosphor-icons/react";
import { enter } from "@/lib/motion";
import { CtaPair } from "@/components/brand/CtaPair";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { GridTexture } from "@/components/brand/GridTexture";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { StickerBurst, StickerPill } from "@/components/graphics/BrandStickers";

/** Popular destinations beyond the two CTAs (home and services). */
const popular = [
  { label: "Pricing", href: "/#pricing", icon: Tag },
  { label: "FAQ", href: "/#faq", icon: Question },
  { label: "Contact", href: "/contact", icon: ChatCircleDots },
] as const;

export default function MarketingNotFound() {
  const reduce = useReducedMotion();

  return (
    <main>
      <section
        data-hero
        className="relative flex min-h-[100dvh] items-center overflow-hidden bg-white px-6 pb-16 pt-24 text-center sm:px-10 sm:pb-12 sm:pt-28"
      >
        <GridTexture tone="light" />
        <div className="relative mx-auto flex w-full max-w-[980px] flex-col items-center">
          <div className="relative w-[200px] sm:w-[260px] lg:w-[300px] sm:[@media(max-height:820px)]:w-[190px]">
            <CrewMascot
              character="otter"
              pose="otter-desk"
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
            className="mt-6 sm:mt-8 sm:[@media(max-height:820px)]:mt-5"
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
            className="mt-9 w-full sm:w-auto sm:[@media(max-height:820px)]:mt-7"
          />
          <motion.nav
            {...enter(reduce, 0.3)}
            aria-label="Popular pages"
            className="mt-8 flex flex-wrap items-center justify-center gap-2 sm:mt-10 sm:gap-3 sm:[@media(max-height:820px)]:mt-6"
          >
            <span className="w-full text-xs font-semibold uppercase tracking-[0.12em] text-soft sm:mr-1 sm:w-auto">
              Popular
            </span>
            {popular.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group inline-flex h-11 items-center gap-2 rounded-proof bg-paper pl-1.5 pr-3.5 text-sm sm:pr-4 sm:text-[15px] font-semibold text-ink ring-1 ring-rule transition-colors duration-200 hover:bg-white hover:ring-sage focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-neon sm:h-8 sm:w-8 text-ink">
                  <Icon size={16} weight="bold" aria-hidden />
                </span>
                {label}
              </Link>
            ))}
          </motion.nav>
        </div>
      </section>
    </main>
  );
}
