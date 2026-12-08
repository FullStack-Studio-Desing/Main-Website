"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Minus, Plus, Question } from "@phosphor-icons/react";
import type { ServicePage } from "@/data/service-pages";
import type { ServiceCrew } from "@/data/service-crew";
import { DUR, EASE_OUT, STAGGER, reveal } from "@/lib/motion";
import { StickerQuote } from "@/components/graphics/BrandStickers";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { onLight } from "./shared";

/** Three or four short questions in the homepage accordion. */
export function ServiceFaq({ page, crew }: { page: ServicePage; crew: ServiceCrew }) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-24 lg:py-32">
      <div className="relative mx-auto grid max-w-[1280px] gap-10 px-6 sm:px-10 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div className="relative">
          <StickerQuote
            tone="mint"
            className="pointer-events-none absolute -top-6 right-0 h-20 w-24 sm:h-24 sm:w-28 lg:-top-10 lg:right-auto lg:left-[62%]"
          />
          <Eyebrow icon={<Question size={20} weight="duotone" style={{ color: onLight(crew.accent) }} aria-hidden />}>
            FAQ
          </Eyebrow>
          <DisplayHeading emphasis="answers" accent={onLight(crew.accent)} delay={0.05} className="relative mt-6">
            Straight
          </DisplayHeading>
          <motion.div {...reveal(reduce, 0.1)} className="mt-8 hidden lg:block">
            <Link
              href="/contact"
              className="group/link inline-flex items-center gap-2 text-lg font-semibold text-ink underline decoration-neon decoration-2 underline-offset-[6px] hover:decoration-ink"
            >
              Ask us anything
              <ArrowRight
                size={18}
                weight="bold"
                className="transition-transform duration-200 group-hover/link:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </motion.div>
        </div>

        <ul className="divide-y divide-rule border-y border-rule">
          {page.faqs.map((item, i) => {
            const isOpen = open === i;
            const panelId = `${baseId}-panel-${i}`;
            const buttonId = `${baseId}-button-${i}`;
            return (
              <motion.li key={item.q} {...reveal(reduce, 0.05 + i * STAGGER)}>
                <button
                  type="button"
                  id={buttonId}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-6 py-6 text-left transition-opacity duration-150 active:opacity-80 sm:py-7"
                >
                  <span className="text-xl font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[22px]">
                    {item.q}
                  </span>
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 transition-colors duration-200 ${
                      isOpen ? "bg-neon text-ink ring-neon" : "bg-white text-ink ring-rule"
                    }`}
                    aria-hidden
                  >
                    {isOpen ? <Minus size={18} weight="bold" /> : <Plus size={18} weight="bold" />}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      key="answer"
                      initial={reduce ? { opacity: 1 } : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{ duration: DUR.fast, ease: EASE_OUT }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-[40rem] pb-7 text-lg leading-relaxed text-body">{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
