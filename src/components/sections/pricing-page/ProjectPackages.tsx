"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check } from "@phosphor-icons/react";
import { btnInverse } from "@/components/buttons";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { GridTexture } from "@/components/brand/GridTexture";
import { projectPackages, projectsSection as copy, projectSteps } from "@/data/pricing-page";
import { reveal, STAGGER } from "@/lib/motion";
import { ProjectArt } from "./ProjectArt";

/** Forest chapter: websites and apps as one-time projects, then how a project runs. */
export function ProjectPackages() {
  const reduce = useReducedMotion();

  return (
    <section id="projects" className="relative scroll-mt-16 overflow-hidden bg-forest py-20 text-white lg:py-28">
      <GridTexture />
      <div className="relative mx-auto max-w-[1280px] px-6 sm:px-10">
        <div className="lg:flex lg:items-end lg:justify-between lg:gap-12">
          <DisplayHeading
            tone="dark"
            emphasis={<span className="block">{copy.emphasis}</span>}
            className="text-[13vw] sm:text-[76px] lg:text-[96px]"
          >
            <span className="block">{copy.headline}</span>
          </DisplayHeading>
          <motion.p
            {...reveal(reduce, 0.06)}
            className="mt-6 max-w-[28rem] text-lg font-medium leading-snug text-white/80 sm:text-2xl lg:mt-0 lg:pb-2"
          >
            {copy.intro}
          </motion.p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-16">
          {projectPackages.map((item, i) => (
            <motion.article
              key={item.id}
              id={item.id}
              {...reveal(reduce, (i % 2) * STAGGER * 2, { amount: 0.15 })}
              className="flex scroll-mt-28 flex-col rounded-[28px] bg-white p-3 text-ink"
            >
              <ProjectArt kind={item.art} />
              <div className="flex flex-1 flex-col px-4 pb-4 pt-6 sm:px-5 sm:pb-5">
                <h3 className="text-[28px] font-semibold leading-tight tracking-[-0.02em]">{item.name}</h3>
                <p className="mt-2 text-lg leading-snug text-body">{item.line}</p>
                <ul className="mt-6 grid flex-1 content-start gap-x-6 gap-y-3 xl:grid-cols-2">
                  {item.includes.map((line) => (
                    <li key={line} className="flex items-start gap-2.5 text-base font-medium leading-snug">
                      <Check size={18} weight="bold" className="mt-0.5 shrink-0 text-leaf" aria-hidden />
                      {line}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5">
                  <p>
                    <span className="flex items-baseline gap-2">
                      <span className="text-lg font-medium text-body">{copy.pricePrefix}</span>
                      <span className="font-display text-[44px] leading-none tracking-[-0.01em]">{item.price}</span>
                    </span>
                    <span className="mt-1.5 block text-base text-body">{copy.priceNote}</span>
                  </p>
                  <Link
                    href="/contact"
                    aria-label={`${copy.cta} for a ${item.name.toLowerCase()}`}
                    className={`${btnInverse} group/btn h-14 px-6`}
                  >
                    {copy.cta}
                    <ArrowRight
                      size={18}
                      weight="bold"
                      aria-hidden
                      className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
                    />
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        <ol className="mt-14 grid gap-8 md:grid-cols-3 lg:mt-20">
          {projectSteps.map((step, i) => (
            <motion.li key={step.title} {...reveal(reduce, i * STAGGER * 2)} className="flex gap-4">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neon font-display text-xl text-ink" aria-hidden>
                {i + 1}
              </span>
              <div>
                <h3 className="pt-1.5 text-xl font-semibold leading-snug">{step.title}</h3>
                <p className="mt-1.5 text-lg leading-snug text-white/75">{step.line}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
