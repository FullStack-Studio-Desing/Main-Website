"use client";

import { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Minus, Plus, ChatCircleDots } from "@phosphor-icons/react";
import { faq } from "@/data/site-copy";
import {
  StickerBurst,
  StickerPill,
} from "@/components/graphics/BrandStickers";
import { reveal } from "@/lib/motion";

type FaqItem = (typeof faq)[number];

function FaqColumn({
  items,
  startIndex,
  reduce,
  className = "",
}: {
  items: readonly FaqItem[];
  startIndex: number;
  reduce: boolean | null;
  className?: string;
}) {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(startIndex === 0 ? 0 : null);

  return (
    <ul
      className={`divide-y divide-rule border-y border-rule ${className}`.trim()}
    >
      {items.map((item, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-panel-${i}`;
        const buttonId = `${baseId}-button-${i}`;
        return (
          <motion.li
            key={item.q}
            {...reveal(reduce, (startIndex + i) * 0.04, { y: 12, amount: 0.3, duration: 0.45 })}
          >
            <button
              type="button"
              id={buttonId}
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-start justify-between gap-6 py-6 text-left"
            >
              <span className="text-lg font-medium tracking-[-0.01em] text-ink sm:text-xl">
                {item.q}
              </span>
              <span
                className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper text-ink"
                aria-hidden
              >
                {isOpen ? (
                  <Minus size={16} weight="bold" />
                ) : (
                  <Plus size={16} weight="bold" />
                )}
              </span>
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
            >
              <p className="pb-6 text-base leading-relaxed text-body">
                {item.a}
              </p>
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}

/** `page`: the section opens /faq, so it carries the h1 and clears the header. */
export function FAQ({ page = false }: { page?: boolean } = {}) {
  const reduce = useReducedMotion();
  const Heading = page ? "h1" : "h2";
  const mid = Math.ceil(faq.length / 2);
  const left = faq.slice(0, mid);
  const right = faq.slice(mid);

  return (
    <section
      id="faq"
      className={`scroll-mt-24 bg-white ${page ? "pb-24 pt-32 lg:pb-32 lg:pt-44" : "py-24 lg:py-32"}`}
      aria-labelledby="faq-heading"
    >
      <div className="relative mx-auto max-w-[1536px] px-6 sm:px-10">
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <StickerPill tone="paper">
              <ChatCircleDots size={16} weight="duotone" className="text-leaf" />
              Straight answers
            </StickerPill>
            <StickerBurst
              className="pointer-events-none absolute -right-7 -top-4 h-7 w-7"
              tone="neon"
            />
          </div>
        </div>
        <Heading
          id="faq-heading"
          className="text-balance text-center font-display text-[36px] uppercase leading-[0.95] tracking-[-0.0143em] text-ink sm:text-[48px] lg:text-[56px] lg:leading-[48px]"
        >
          Questions we hear{" "}
          <span className="text-leaf">before the call</span>
        </Heading>
        <p className="mx-auto mt-6 max-w-[520px] text-center text-lg font-medium leading-snug text-ink sm:text-xl">
          Timing, plans, spend, and what to bring.
        </p>

        <div className="mt-16 grid grid-cols-1 gap-0 md:grid-cols-2 md:gap-x-12 lg:gap-x-16">
          <FaqColumn items={left} startIndex={0} reduce={reduce} />
          <FaqColumn
            items={right}
            startIndex={mid}
            reduce={reduce}
            className="border-t-0 md:border-t"
          />
        </div>
      </div>
    </section>
  );
}
