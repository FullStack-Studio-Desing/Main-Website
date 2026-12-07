"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Code } from "@phosphor-icons/react";
import { platforms } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";
import { mediaUrl } from "@/lib/media";

const ease = [0.16, 1, 0.3, 1] as const;

type Platform = (typeof platforms)[number];

function Spotlight({ platform, flip }: { platform: Platform; flip: boolean }) {
  const reduce = useReducedMotion();

  const reveal = (delay: number, x = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24, x },
          whileInView: { opacity: 1, y: 0, x: 0 },
          viewport: { once: true, amount: 0.25 },
          transition: { duration: 0.7, delay, ease },
        };

  return (
    <section
      id={platform.id}
      className="scroll-mt-24 overflow-hidden border-t border-rule bg-white py-20 first:border-t-0 sm:py-24 lg:py-32"
    >
      <div
        className={`mx-auto grid max-w-[1280px] items-center gap-10 px-6 sm:px-10 lg:gap-20 ${
          flip ? "lg:grid-cols-[6fr_5fr]" : "lg:grid-cols-[5fr_6fr]"
        }`}
      >
        {/* Character. Its white backdrop melts into the section; on desktop it runs
            1.5x the column width and bleeds into the gutters. */}
        <motion.div
          {...reveal(0, flip ? 32 : -32)}
          className={`mx-auto w-full max-w-[300px] sm:max-w-[400px] lg:-mx-[25%] lg:w-[150%] lg:max-w-none ${
            flip ? "lg:order-2" : ""
          }`}
        >
          <Image
            src={platform.image}
            alt={platform.imageAlt}
            width={1024}
            height={1024}
            sizes="(min-width: 1024px) 780px, (min-width: 640px) 400px, 300px"
            className="h-auto w-full select-none"
          />
        </motion.div>

        <div className={`relative z-10 ${flip ? "lg:order-1" : ""}`}>
          <motion.div {...reveal(0.05)} className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rule bg-white">
              {platform.logo ? (
                <Image
                  src={mediaUrl(platform.logo)}
                  alt=""
                  width={22}
                  height={22}
                  className="h-[22px] w-auto"
                  unoptimized
                />
              ) : (
                <Code size={20} weight="bold" style={{ color: platform.accent }} aria-hidden />
              )}
            </span>
            <span className="text-sm font-medium uppercase tracking-[0.14em] text-body">
              {platform.eyebrow}
            </span>
          </motion.div>

          <motion.h2
            {...reveal(0.1)}
            className="mt-6 font-display text-[40px] uppercase leading-[0.92] tracking-[-0.02em] text-ink sm:text-[56px] lg:text-[64px]"
          >
            {platform.headline}{" "}
            <span style={{ color: platform.accent }}>{platform.headlineEmphasis}</span>
          </motion.h2>

          <motion.p
            {...reveal(0.15)}
            className="mt-6 max-w-[38rem] text-lg leading-snug text-body sm:text-xl"
          >
            {platform.intro}
          </motion.p>

          <ul className="mt-10 grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {platform.items.map((item, i) => (
              <motion.li key={item.title} {...reveal(0.2 + i * 0.04)} className="flex gap-3">
                <span
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: platform.accent }}
                  aria-hidden
                >
                  <Check size={14} weight="bold" />
                </span>
                <div>
                  <h3 className="text-[17px] font-semibold leading-tight text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-snug text-body">{item.detail}</p>
                </div>
              </motion.li>
            ))}
          </ul>

          <motion.div {...reveal(0.3)} className="mt-10 flex flex-wrap gap-2">
            {platform.included.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-rule px-3.5 py-1.5 text-sm font-medium text-ink"
              >
                {tag}
              </span>
            ))}
          </motion.div>

          <motion.div
            {...reveal(0.35)}
            className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
          >
            <Link
              href={platform.ctaHref}
              className={`${btnPrimary} group/btn h-14 w-full px-7 text-[17px] sm:w-auto`}
            >
              {platform.cta}
              <ArrowRight
                size={20}
                weight="bold"
                className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
                aria-hidden
              />
            </Link>
            <Link
              href={platform.secondaryHref}
              className="inline-flex h-14 w-full items-center justify-center rounded-action border border-ink/15 bg-white px-7 text-[17px] font-medium text-ink transition-colors duration-200 hover:bg-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon active:scale-[0.99] sm:w-auto"
            >
              {platform.secondaryCta}
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** Four alternating spotlights: Google Ads, Meta Ads, custom websites, HubSpot. */
export function Platforms() {
  return (
    <div>
      {platforms.map((platform, i) => (
        <Spotlight key={platform.id} platform={platform} flip={i % 2 === 1} />
      ))}
    </div>
  );
}
