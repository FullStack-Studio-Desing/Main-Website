"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Chapter } from "@/components/brand/Chapter";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { Stack } from "@phosphor-icons/react";
import { serviceIcons } from "@/components/graphics/serviceIcons";
import { services } from "@/data/site-copy";
import { serviceCrew } from "@/data/service-crew";
import { crewIds, type CrewId } from "@/data/crew";
import { servicesPillars as copy } from "@/data/services-index";
import { STAGGER, reveal } from "@/lib/motion";
import { CrewBusts } from "./CrewBusts";
import { onLight } from "@/components/sections/service-detail/shared";

/**
 * The faces behind a pillar: each service's own mascot, and when a service is
 * run by the whole crew, other crew members fill in up to three.
 */
function pillarCrew(category: string): CrewId[] {
  const inPillar = services.filter((s) => s.category === category);
  const ids: CrewId[] = [];
  let group = false;
  for (const s of inPillar) {
    const m = serviceCrew[s.slug].mascot;
    if (m === "group") group = true;
    else if (!ids.includes(m)) ids.push(m);
  }
  if (group) for (const id of crewIds) if (ids.length < 3 && !ids.includes(id)) ids.push(id);
  return ids;
}

/** White chapter: Build / Grow / Automate as numbered rows. */
export function PillarRows() {
  const reduce = useReducedMotion();

  return (
    <Chapter tone="white" divider width="wide">
      <div className="max-w-[760px]">
        <Eyebrow icon={<Stack size={20} weight="duotone" className="text-leaf" aria-hidden />}>
          {copy.eyebrow}
        </Eyebrow>
        <DisplayHeading emphasis={copy.emphasis} delay={0.05} className="mt-6">
          {copy.headline}
        </DisplayHeading>
        <motion.p
          {...reveal(reduce, 0.08)}
          className="mt-5 max-w-[34rem] text-xl leading-snug text-body sm:text-2xl"
        >
          {copy.intro}
        </motion.p>
      </div>

      <ol className="mt-12 list-none border-y border-rule lg:mt-16">
        {copy.items.map((pillar, i) => {
          const inPillar = services.filter((s) => s.category === pillar.title);
          return (
            <motion.li
              key={pillar.title}
              {...reveal(reduce, i * STAGGER * 1.4, { y: 18, amount: 0.35, duration: 0.55 })}
              className="group relative border-b border-rule last:border-b-0"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
              />
              <div className="grid grid-cols-1 gap-5 py-9 sm:gap-6 sm:py-11 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-x-10 xl:grid-cols-[72px_minmax(0,1fr)_minmax(0,1.15fr)] xl:items-center xl:gap-10 xl:py-12 xl:pl-6">
                <div className="flex items-center justify-between gap-4 lg:col-span-2 xl:contents">
                  <p className="font-mono text-sm tracking-[0.12em] text-neon-active md:text-base xl:self-start xl:pt-3">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <CrewBusts
                    ids={pillarCrew(pillar.title)}
                    size="w-12"
                    overlap="-ml-3"
                    sizes="96px"
                    ring="#E4EADB"
                    className="pl-[3px] xl:hidden"
                  />
                </div>

                <div className="min-w-0">
                  <h3 className="font-display text-[48px] uppercase leading-[0.88] tracking-[-0.02em] text-ink transition-colors duration-300 group-hover:text-moss sm:text-[56px] lg:text-[64px] xl:text-[72px]">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 max-w-[30rem] text-lg font-medium leading-snug text-body [text-wrap:balance] sm:text-xl">
                    {pillar.line}
                  </p>
                </div>

                <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-end xl:gap-8">
                  <CrewBusts
                    ids={pillarCrew(pillar.title)}
                    size="w-16"
                    overlap="-ml-4"
                    sizes="116px"
                    ring="#E4EADB"
                    className="hidden shrink-0 pl-[3px] xl:flex"
                  />
                  <ul className="flex list-none flex-wrap gap-2.5 lg:max-w-[420px] lg:justify-end xl:max-w-[400px]">
                    {inPillar.map((s) => {
                      const Glyph = serviceIcons[s.icon];
                      const accent = serviceCrew[s.slug].accent;
                      return (
                        <li key={s.slug}>
                          <Link
                            href={`/services/${s.slug}`}
                            className="group/pill inline-flex h-11 items-center gap-2 rounded-full border border-rule bg-white pl-2 pr-4 text-[15px] font-medium text-ink transition-colors duration-200 hover:border-ink/25 hover:bg-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon sm:text-base"
                          >
                            <span
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full"
                              style={{ color: onLight(accent), backgroundColor: `color-mix(in srgb, ${accent} 12%, white)` }}
                            >
                              <Glyph size={16} weight="duotone" aria-hidden />
                            </span>
                            {s.shortLabel}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </Chapter>
  );
}
