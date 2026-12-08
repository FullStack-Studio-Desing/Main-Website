"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { CalendarCheck, Path } from "@phosphor-icons/react";
import type { ServicePage } from "@/data/service-pages";
import type { ServiceCrew } from "@/data/service-crew";
import { DUR, EASE_OUT, reveal } from "@/lib/motion";
import { StickerPill } from "@/components/graphics/BrandStickers";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { onLight } from "./shared";

/** Time between one step and the next; the connector draws in that gap. */
const STEP = 0.32;

/** Dashed connector between two step numbers; wipes in rather than stretching. */
function Connector({
  delay,
  vertical,
  show,
  className,
}: {
  delay: number;
  vertical: boolean;
  /** Driven by the list's visibility (an observer on a clipped 2px line is unreliable). */
  show: boolean;
  className: string;
}) {
  const reduce = useReducedMotion();
  const hidden = vertical ? "inset(0% 0% 100% 0%)" : "inset(0% 100% 0% 0%)";

  return (
    <motion.span
      aria-hidden
      initial={{ clipPath: hidden }}
      animate={{ clipPath: show || reduce ? "inset(0% 0% 0% 0%)" : hidden }}
      transition={reduce ? { duration: 0 } : { duration: DUR.slow + 0.1, delay, ease: EASE_OUT }}
      className={className}
      style={{
        backgroundImage: vertical
          ? "repeating-linear-gradient(to bottom, var(--color-ink) 0 6px, transparent 6px 14px)"
          : "repeating-linear-gradient(to right, var(--color-ink) 0 6px, transparent 6px 14px)",
        opacity: 0.25,
      }}
    />
  );
}

/** "How it works": three numbered steps that reveal left to right, joined by a line that draws in. */
export function ServiceSteps({ page, crew }: { page: ServicePage; crew: ServiceCrew }) {
  const reduce = useReducedMotion();
  const listRef = useRef<HTMLOListElement>(null);
  const listSeen = useInView(listRef, { once: true, amount: 0.3 });

  return (
    <section className="relative overflow-hidden bg-paper py-20 sm:py-24 lg:py-32">
      <div className="relative mx-auto max-w-[1280px] px-6 sm:px-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow icon={<Path size={20} weight="duotone" style={{ color: onLight(crew.accent) }} aria-hidden />}>
              How it works
            </Eyebrow>
            <DisplayHeading emphasis="zero mystery" accent={onLight(crew.accent)} delay={0.05} className="mt-6 [text-wrap:balance]">
              Three steps,
            </DisplayHeading>
          </div>
          <StickerPill tone="neon" className="self-start whitespace-nowrap sm:mb-3 sm:self-auto">
            <CalendarCheck size={16} weight="duotone" />
            Progress every week
          </StickerPill>
        </div>

        <ol ref={listRef} className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-3 lg:gap-10">
          {page.steps.map((step, i) => {
            const delay = 0.1 + i * STEP;
            const last = i === page.steps.length - 1;
            return (
              <li key={step.title} className="relative flex gap-6 lg:block">
                {!last && (
                  <>
                    <Connector
                      vertical
                      show={listSeen}
                      delay={delay + 0.2}
                      className="absolute bottom-[-2.5rem] left-8 top-[72px] w-[2px] -translate-x-1/2 lg:hidden"
                    />
                    <Connector
                      vertical={false}
                      show={listSeen}
                      delay={delay + 0.2}
                      className="absolute left-[80px] right-[-1.5rem] top-8 hidden h-[2px] -translate-y-1/2 lg:block"
                    />
                  </>
                )}

                <motion.span
                  initial={{ opacity: 0, scale: 0.6 }}
                  {...(reduce
                    ? { animate: { opacity: 1, scale: 1 }, transition: { duration: 0 } }
                    : {
                        whileInView: { opacity: 1, scale: 1 },
                        viewport: { once: true, amount: 0.6 },
                        transition: { duration: DUR.base, delay, ease: EASE_OUT },
                      })}
                  className="relative z-10 inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-forest font-display text-[30px] leading-none text-neon shadow-[0_12px_30px_-12px_rgba(18,35,20,0.5)]"
                >
                  {i + 1}
                </motion.span>

                <motion.div
                  {...reveal(reduce, delay + 0.08, { x: -16, y: 0, amount: 0.5 })}
                  className="min-w-0 pt-1 lg:pt-8"
                >
                  <h3 className="font-display text-[32px] uppercase leading-[0.92] tracking-[-0.01em] text-ink sm:text-[40px] lg:text-[44px] [text-wrap:balance]">
                    {step.title}
                  </h3>
                  <p className="mt-3 max-w-[22rem] text-lg leading-snug text-body sm:text-xl">
                    {step.line}
                  </p>
                </motion.div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
