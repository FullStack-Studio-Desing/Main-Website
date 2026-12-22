"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, MagnifyingGlass, Minus, Plus, X } from "@phosphor-icons/react";
import { btnInverse } from "@/components/buttons";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { GridTexture } from "@/components/brand/GridTexture";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { faqGroups, faqHero as copy } from "@/data/faq-page";
import { enter } from "@/lib/motion";
import { cn } from "@/lib/utils";

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

function Question({ id, q, a, startOpen }: { id: string; q: string; a: string; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <li>
      <h3>
        <button
          type="button"
          id={`${id}-button`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen((v) => !v)}
          className="group/q flex w-full items-center justify-between gap-5 rounded-xl py-5 text-left outline-none focus-visible:ring-4 focus-visible:ring-neon sm:py-6"
        >
          <span className="text-lg font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[22px]">{q}</span>
          <span
            aria-hidden
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition-colors duration-200",
              open ? "bg-neon" : "bg-paper group-hover/q:bg-mint",
            )}
          >
            {open ? <Minus size={18} weight="bold" /> : <Plus size={18} weight="bold" />}
          </span>
        </button>
      </h3>
      {/* Closed answers stay in the HTML for search engines. */}
      <div id={`${id}-panel`} role="region" aria-labelledby={`${id}-button`} hidden={!open}>
        <p className="max-w-[42rem] pb-7 text-lg leading-relaxed text-body">{a}</p>
      </div>
    </li>
  );
}

/** /faq: search on top, topics on the side, every question grouped by topic. */
export function FaqExplorer() {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const terms = words(query);
  const searching = terms.length > 0;
  const groups = faqGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const text = `${group.label} ${item.q} ${item.a}`.toLowerCase();
        return terms.every((term) => text.includes(term));
      }),
    }))
    .filter((group) => group.items.length > 0);
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <>
      <section data-hero className="relative overflow-hidden bg-white pt-28 sm:pt-36 lg:pt-32">
        <GridTexture tone="light" />
        <div className="relative mx-auto grid max-w-[1280px] items-end gap-x-10 px-6 sm:px-10 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="lg:self-center lg:pb-16">
            <DisplayHeading
              as="h1"
              entrance="enter"
              emphasis={<span className="block">{copy.emphasis}</span>}
              className="text-[19vw] leading-[0.86] tracking-[-0.03em] text-forest sm:text-[112px] lg:text-[128px]"
            >
              <span className="block">{copy.headline}</span>
            </DisplayHeading>
            <motion.p
              {...enter(reduce, 0.08)}
              className="mt-6 max-w-[30rem] text-lg font-medium leading-snug text-body sm:text-2xl"
            >
              {copy.sub}
            </motion.p>
            <motion.div {...enter(reduce, 0.14)} role="search" className="relative mt-8 max-w-[560px]">
              <MagnifyingGlass
                size={22}
                weight="bold"
                aria-hidden
                className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-ink"
              />
              <input
                type="text"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={copy.placeholder}
                placeholder={copy.placeholder}
                className="h-16 w-full rounded-action border border-ink/20 bg-white pl-14 pr-14 text-lg text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-[#62675a] focus:border-leaf focus:ring-4 focus:ring-neon/40"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-ink outline-none hover:bg-paper focus-visible:ring-4 focus-visible:ring-neon"
                >
                  <X size={18} weight="bold" aria-hidden />
                </button>
              )}
            </motion.div>
            <p role="status" className="sr-only">
              {searching ? `${count} questions found` : ""}
            </p>
          </div>
          <CrewMascot
            character="owl"
            crop="waist"
            enterFrom="bottom"
            onMount
            delay={0.2}
            priority
            alt=""
            sizes="(min-width: 1024px) 560px, 390px"
            className="mx-auto mt-8 w-[280px] mix-blend-multiply lg:mt-0 lg:w-full"
          />
        </div>
      </section>

      <section className="bg-paper py-14 sm:py-20 lg:py-24">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-8 px-6 sm:px-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="Topics" className="min-w-0 lg:sticky lg:top-32 lg:self-start">
            <ul className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:-mx-10 sm:px-10 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
              {groups.map((group) => (
                <li key={group.id} className="shrink-0">
                  <a
                    href={`#${group.id}`}
                    className="inline-flex h-11 items-center whitespace-nowrap rounded-action bg-white px-4 text-base font-medium text-ink outline-none transition-colors duration-200 hover:bg-mint focus-visible:ring-4 focus-visible:ring-neon lg:w-full lg:bg-transparent"
                  >
                    {group.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex min-h-[60vh] min-w-0 flex-col gap-6">
            {groups.map((group, g) => (
              <div key={group.id} id={group.id} className="scroll-mt-28 rounded-[28px] bg-white p-6 sm:p-9 lg:p-10">
                <h2 className="font-display text-[32px] uppercase leading-[0.95] tracking-[-0.01em] text-ink sm:text-[40px]">
                  {group.label}
                </h2>
                <ul className="mt-3 divide-y divide-rule">
                  {group.items.map((item, i) => (
                    // Remount when a search starts or ends: matches open, the rest close again.
                    <Question
                      key={`${item.q}-${searching}`}
                      id={`${group.id}-${faqGroups.find((x) => x.id === group.id)!.items.indexOf(item)}`}
                      q={item.q}
                      a={item.a}
                      startOpen={searching || (g === 0 && i === 0)}
                    />
                  ))}
                </ul>
                {group.link && (
                  <Link
                    href={group.link.href}
                    className="group/link mt-4 inline-flex items-center gap-2 rounded text-lg font-semibold text-ink underline decoration-neon decoration-2 underline-offset-[6px] outline-none hover:decoration-ink focus-visible:ring-4 focus-visible:ring-neon"
                  >
                    {group.link.label}
                    <ArrowRight
                      size={18}
                      weight="bold"
                      aria-hidden
                      className="transition-transform duration-200 group-hover/link:translate-x-0.5"
                    />
                  </Link>
                )}
              </div>
            ))}
            {groups.length === 0 && (
              <div className="rounded-[28px] bg-white p-8 sm:p-12">
                <p className="text-2xl font-semibold text-ink">{copy.empty}</p>
                <Link href={copy.emptyCta.href} className={`${btnInverse} mt-6 h-14 px-6`}>
                  {copy.emptyCta.label}
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
