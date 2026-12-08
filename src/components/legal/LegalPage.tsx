"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarBlank, CaretDown } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { enter } from "@/lib/motion";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { GridTexture } from "@/components/brand/GridTexture";
import { CrewMascot } from "@/components/graphics/CrewMascot";

export type LegalSection = { title: string; content: ReactNode };

function slug(title: string) {
  return title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Tracks which section is being read: the last one whose top has passed the
 * reading line just under the sticky header. At the very bottom of the page
 * the last section wins, since short closing sections never reach the line.
 */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    const line = 160;
    let frame = 0;
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 4) {
        setActive(ids[ids.length - 1]);
        return;
      }
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ids]);

  return active;
}

function TocLinks({
  items,
  active,
  onPick,
  roomy = false,
}: {
  items: { id: string; title: string }[];
  active?: string;
  onPick?: () => void;
  /** Taller rows for touch (44px tap targets). */
  roomy?: boolean;
}) {
  return (
    <ol className="flex flex-col">
      {items.map((item, i) => {
        const on = item.id === active;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={onPick}
              aria-current={on ? "location" : undefined}
              className={cn(
                "group relative flex gap-3 rounded-lg pl-4 text-[15px] leading-snug outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-neon",
                roomy ? "min-h-11 items-center py-2.5" : "py-2",
                on ? "font-semibold text-ink" : "text-body hover:text-ink",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute inset-y-1.5 left-0 w-[3px] origin-top rounded-full bg-neon transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  on ? "scale-y-100" : "scale-y-0",
                )}
              />
              <span aria-hidden className="w-5 shrink-0 tabular-nums text-soft">
                {String(i + 1).padStart(2, "0")}
              </span>
              {item.title}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Shared shell for the legal pages: a paper hero band with the title, the
 * "Last updated" pill and the owl, then the text with a sticky table of
 * contents (desktop) or a collapsible "On this page" (phone and tablet).
 * Reading pages stay still: only the headline has an entrance.
 */
export function LegalPage({
  title,
  emphasis,
  updated,
  sections,
}: {
  title: string;
  emphasis?: string;
  updated: string;
  sections: LegalSection[];
}) {
  const reduce = useReducedMotion();
  const items = sections.map((s) => ({ id: slug(s.title), title: s.title }));
  const [ids] = useState(() => items.map((i) => i.id));
  const active = useActiveSection(ids);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  /** Short titles ("Privacy Policy") can run larger on tablets; long ones must fit beside the owl. */
  const short = (title + (emphasis ?? "")).length <= 14;

  return (
    <main>
      <section
        data-hero
        className="relative overflow-hidden border-b border-rule bg-paper pb-12 pt-32 sm:flex sm:min-h-[40vh] sm:flex-col sm:justify-end sm:pb-14 sm:pt-40 lg:pt-44"
      >
        <GridTexture tone="light" />
        <div className="relative mx-auto flex w-full max-w-[1180px] flex-col justify-end px-6 sm:px-10 sm:pr-[260px] md:pr-[300px] lg:pr-[340px]">
          <DisplayHeading
            as="h1"
            entrance="enter"
            emphasis={emphasis}
            className={cn(
              "text-[14vw] leading-[0.88] tracking-[-0.03em] sm:text-[76px] lg:text-[96px]",
              short && "md:text-[clamp(80px,11vw,96px)]",
            )}
          >
            {title}
          </DisplayHeading>
          <motion.p
            {...enter(reduce, 0.1)}
            className="mt-6 inline-flex h-10 items-center gap-2 self-start rounded-proof bg-white pl-2 pr-4 text-sm font-medium text-ink ring-1 ring-rule sm:text-[15px]"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-neon">
              <CalendarBlank size={15} weight="bold" aria-hidden />
            </span>
            Last updated {updated}
          </motion.p>
        </div>
        <CrewMascot
          character="owl"
          pose="owl-phone"
          alt=""
          sizes="(min-width: 1024px) 300px, (min-width: 768px) 280px, 230px"
          className="pointer-events-none absolute bottom-0 right-[max(1.5rem,calc((100vw-1180px)/2+1.5rem))] hidden w-[230px] translate-y-[4%] mix-blend-multiply sm:block md:w-[280px] lg:w-[300px]"
        />
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-6 sm:px-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-16 xl:gap-20">
          <aside className="hidden lg:block">
            <nav aria-label="On this page" className="sticky top-32">
              <p className="mb-3 pl-4 text-xs font-semibold uppercase tracking-[0.14em] text-soft">
                On this page
              </p>
              <TocLinks items={items} active={active} />
            </nav>
          </aside>

          <div className="min-w-0 max-w-3xl">
            <details
              ref={detailsRef}
              className="group mb-10 rounded-2xl bg-paper ring-1 ring-rule lg:hidden"
            >
              <summary className="flex h-14 cursor-pointer list-none items-center justify-between rounded-2xl px-5 text-base font-semibold text-ink outline-none focus-visible:ring-4 focus-visible:ring-neon [&::-webkit-details-marker]:hidden">
                On this page
                <CaretDown
                  size={18}
                  weight="bold"
                  aria-hidden
                  className="transition-transform duration-200 group-open:rotate-180"
                />
              </summary>
              <nav aria-label="On this page" className="border-t border-rule px-2 pb-3 pt-2">
                <TocLinks
                  roomy
                  items={items}
                  onPick={() => detailsRef.current?.removeAttribute("open")}
                />
              </nav>
            </details>

            <div className="flex flex-col text-[17px] leading-relaxed text-body">
              {sections.map((s, i) => (
                <section
                  key={items[i].id}
                  id={items[i].id}
                  aria-labelledby={`${items[i].id}-title`}
                  className={cn("scroll-mt-28", i > 0 && "mt-10 border-t border-rule pt-10")}
                >
                  <h2
                    id={`${items[i].id}-title`}
                    className="flex items-baseline gap-3 text-2xl font-semibold leading-8 tracking-[-0.01em] text-ink"
                  >
                    <span aria-hidden className="font-display text-xl text-leaf">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {s.title}
                  </h2>
                  <div className="mt-4 flex flex-col gap-3">{s.content}</div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
