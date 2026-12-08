"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, SquaresFour } from "@phosphor-icons/react";
import { services, type ServiceSlug } from "@/data/site-copy";
import { serviceCrew } from "@/data/service-crew";
import { reveal } from "@/lib/motion";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { ServiceCardList } from "@/components/sections/services-index/ServiceCard";
import { onLight } from "./shared";

/** The six other services, in the same cards as the /services grid. */
export function OtherServices({ current }: { current: ServiceSlug }) {
  const reduce = useReducedMotion();
  const others = services.filter((s) => s.slug !== current);
  const accent = onLight(serviceCrew[current].accent);

  return (
    <section className="relative overflow-hidden bg-paper py-20 sm:py-24 lg:py-32">
      <div className="relative mx-auto max-w-[1280px] px-6 sm:px-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow icon={<SquaresFour size={20} weight="duotone" style={{ color: accent }} aria-hidden />}>
              Other services
            </Eyebrow>
            <DisplayHeading emphasis={<span className="block">the stack</span>} accent={accent} delay={0.05} className="mt-6">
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

        <ServiceCardList items={others} hint="Swipe for more" className="mt-12 sm:mt-14" />
      </div>
    </section>
  );
}
