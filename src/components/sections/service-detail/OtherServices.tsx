"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, SquaresFour } from "@phosphor-icons/react";
import { services, type ServiceSlug } from "@/data/site-copy";
import { serviceCrew } from "@/data/service-crew";
import { STAGGER, reveal } from "@/lib/motion";
import { serviceIcons } from "@/components/graphics/serviceIcons";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { ServiceAvatar } from "./shared";

/** The six other services as cards with their crew portrait. */
export function OtherServices({ current }: { current: ServiceSlug }) {
  const reduce = useReducedMotion();
  const others = services.filter((s) => s.slug !== current);
  const accent = serviceCrew[current].accent;

  return (
    <section className="relative overflow-hidden bg-paper py-20 sm:py-24 lg:py-32">
      <div className="relative mx-auto max-w-[1280px] px-6 sm:px-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow icon={<SquaresFour size={20} weight="duotone" style={{ color: accent }} aria-hidden />}>
              Other services
            </Eyebrow>
            <DisplayHeading emphasis="the stack" accent={accent} delay={0.05} className="mt-6">
              Round out
            </DisplayHeading>
          </div>
          <motion.div {...reveal(reduce, 0.1)}>
            <Link
              href="/services"
              className="group/link inline-flex items-center gap-2 text-lg font-semibold text-ink underline decoration-neon decoration-2 underline-offset-[6px] hover:decoration-ink sm:mb-3"
            >
              All services
              <ArrowUpRight
                size={18}
                weight="bold"
                className="transition-transform duration-200 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </motion.div>
        </div>

        <ul className="mt-12 grid gap-4 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((item, i) => {
            const Glyph = serviceIcons[item.icon];
            const c = serviceCrew[item.slug];
            return (
              <motion.li key={item.slug} {...reveal(reduce, 0.05 + i * STAGGER)}>
                <Link
                  href={`/services/${item.slug}`}
                  className="group relative flex h-full items-center gap-5 overflow-hidden rounded-[24px] bg-white p-5 ring-1 ring-rule transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(18,35,20,0.45)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon sm:p-6"
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-neon transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
                  />
                  <ServiceAvatar
                    mascot={c.mascot}
                    px={96}
                    className="w-20 transition-transform duration-300 group-hover:scale-[1.04] sm:w-24"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-body">
                      <Glyph size={16} weight="duotone" style={{ color: c.accent }} aria-hidden />
                      {item.category}
                    </span>
                    <span className="mt-2 block font-display text-[24px] uppercase leading-[0.95] tracking-[-0.01em] text-ink sm:text-[26px]">
                      {item.shortLabel}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-ink ring-1 ring-rule transition-colors duration-200 group-hover:bg-neon group-hover:ring-neon"
                  >
                    <ArrowUpRight
                      size={18}
                      weight="bold"
                      className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
