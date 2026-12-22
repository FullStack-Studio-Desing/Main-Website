"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "@phosphor-icons/react";
import { plans } from "@/data/site-copy";
import { btnPrimary, btnInverse } from "@/components/buttons";
import { reveal, STAGGER } from "@/lib/motion";

export function Pricing() {
  const reduce = useReducedMotion();

  return (
    <section
      id="pricing"
      className="scroll-mt-24 bg-white py-24 lg:py-32"
      aria-labelledby="pricing-heading"
    >
      <div className="mx-auto max-w-[1536px] px-6 sm:px-10">
        <motion.div {...reveal(reduce)} className="mx-auto max-w-[800px] text-center">
          <h2
            id="pricing-heading"
            className="text-balance font-display text-[36px] uppercase leading-[0.95] tracking-[-0.0143em] text-ink sm:text-[48px] lg:text-[56px] lg:leading-[48px]"
          >
            Flat monthly <span className="text-leaf">pricing</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[640px] text-lg font-medium leading-snug text-ink sm:text-xl">
            No hourly billing, no surprise invoices. Upgrade any time.
          </p>
        </motion.div>

        <div className="mx-auto mt-16 grid max-w-[1280px] grid-cols-1 gap-6 lg:grid-cols-3 lg:items-end">
          {plans.map((plan, i) => {
            const dark = plan.highlighted;
            return (
              <motion.div
                key={plan.name}
                {...reveal(reduce, i * STAGGER * 2, { y: 24, amount: 0.3 })}
                className={`relative flex flex-col rounded-shell p-8 lg:p-10 ${
                  dark
                    ? "bg-moss text-white shadow-cinematic-glow lg:min-h-[640px] lg:py-16 lg:scale-[1.03]"
                    : "bg-paper text-ink"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-2xl font-medium leading-8 tracking-[-0.0125em]">
                    {plan.name}
                  </h3>
                  {dark && (
                    <span className="shrink-0 rounded-action bg-neon px-3 py-1 text-sm font-medium text-ink">
                      Most popular
                    </span>
                  )}
                </div>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-[48px] leading-none tracking-[-0.01em]">
                    {plan.price}
                  </span>
                  <span
                    className={`text-base ${dark ? "text-white/60" : "text-soft"}`}
                  >
                    {plan.period}
                  </span>
                </div>
                <p
                  className={`mt-4 text-base leading-relaxed ${
                    dark ? "text-white/80" : "text-body"
                  }`}
                >
                  {plan.tagline}
                </p>

                <ul className="mt-8 flex flex-1 flex-col gap-3.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3">
                      <Check
                        size={18}
                        weight="bold"
                        className={`mt-0.5 shrink-0 ${dark ? "text-neon" : "text-leaf"}`}
                      />
                      <span
                        className={`text-balance text-base leading-snug ${
                          dark ? "text-white/90" : "text-body"
                        }`}
                      >
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/contact"
                  className={`mt-10 w-full ${dark ? btnPrimary : btnInverse}`}
                >
                  Get started
                </Link>
              </motion.div>
            );
          })}
        </div>

        <p className="mt-12 text-center text-lg font-medium text-body">
          Just need a website or an app?{" "}
          <Link
            href="/pricing#projects"
            className="whitespace-nowrap rounded font-semibold text-ink underline decoration-neon decoration-2 underline-offset-[6px] outline-none hover:decoration-ink focus-visible:ring-4 focus-visible:ring-neon"
          >
            See one-time projects
          </Link>
        </p>
      </div>
    </section>
  );
}
