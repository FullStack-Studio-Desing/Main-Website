"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarCheck,
  ChatCircleDots,
  Clock,
  EnvelopeSimple,
  Lightning,
  ShieldCheck,
} from "@phosphor-icons/react";
import { brand } from "@/data/site-copy";
import { ContactFormCard } from "@/components/ContactFormCard";
import { GoogleSchedulingButton } from "@/components/GoogleSchedulingButton";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { GlowBlob } from "@/components/brand/GlowBlob";
import { GridTexture } from "@/components/brand/GridTexture";
import { CtaPair } from "@/components/brand/CtaPair";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { CrewLineup } from "@/components/graphics/CrewLineup";
import { TechMarquee } from "@/components/graphics/TechMarquee";
import { enter, reveal } from "@/lib/motion";

const copy = {
  eyebrow: "Contact",
  headline: "Let's grow",
  emphasis: "together",
  line: "Tell us where you want to be in 90 days, and we'll map the way there.",
  chips: [
    { label: "Reply in 1 day", icon: Lightning },
    { label: "No obligation", icon: ShieldCheck },
  ],
  booking: "Book a call",
  formTitle: "Send a message",
  platformsEyebrow: "Platforms",
  platformsHeadline: "Platforms we",
  platformsEmphasis: "work with",
  crewHeadline: "Four specialists,",
  crewEmphasis: "one team.",
  crewLine: "Google, Meta, websites and HubSpot, run as one plan.",
} as const;

/** Two-column layout only on landscape screens from lg (laptops, iPad landscape). */
const twoCol = "lg:landscape:grid-cols-[minmax(0,1fr)_minmax(0,500px)] xl:landscape:grid-cols-[minmax(0,1fr)_minmax(0,540px)]";

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex h-10 items-center gap-2 rounded-proof bg-paper pl-1.5 pr-4 text-sm font-semibold text-ink ring-1 ring-rule sm:text-[15px]">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-neon text-ink">
        {icon}
      </span>
      {children}
    </span>
  );
}

function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink ring-1 ring-rule">
        {icon}
      </span>
      <div className="min-w-0 text-base font-medium leading-snug text-body">{children}</div>
    </div>
  );
}

function ContactHero() {
  const reduce = useReducedMotion();

  return (
    <section
      data-hero
      id="contact"
      className="relative flex items-center overflow-hidden bg-white pb-16 pt-28 text-ink sm:pb-20 sm:pt-36 lg:landscape:min-h-[100dvh] lg:landscape:pb-12 lg:landscape:pt-28 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:pb-6 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:pt-24"
    >
      <GridTexture tone="light" />
      <div className="relative mx-auto w-full max-w-[1280px] px-6 sm:px-10">
        <div className={`grid grid-cols-1 gap-y-10 sm:gap-y-12 lg:landscape:gap-x-14 lg:landscape:gap-y-9 xl:landscape:gap-x-20 ${twoCol}`}>
          {/* A: pitch */}
          <div className="lg:landscape:self-end">
            <Eyebrow
              entrance="enter"
              icon={<ChatCircleDots size={22} weight="duotone" className="text-leaf" />}
            >
              {copy.eyebrow}
            </Eyebrow>
            <DisplayHeading
              as="h1"
              entrance="enter"
              delay={0.05}
              emphasis={copy.emphasis}
              className="mt-6 text-[17vw] leading-[0.86] tracking-[-0.03em] sm:text-[112px] lg:text-[112px] lg:landscape:text-[clamp(72px,7vw,108px)] [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:mt-4 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:text-[68px]"
            >
              {copy.headline}
            </DisplayHeading>
            <motion.p
              {...enter(reduce, 0.1)}
              className="mt-6 max-w-[30rem] text-lg font-medium leading-snug text-body sm:text-2xl [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:mt-4 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:text-xl"
            >
              {copy.line}
            </motion.p>
            <motion.div {...enter(reduce, 0.16)} className="mt-6 flex flex-wrap gap-3 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:mt-5">
              {copy.chips.map(({ label, icon: Icon }) => (
                <Chip key={label} icon={<Icon size={16} weight="bold" aria-hidden />}>
                  {label}
                </Chip>
              ))}
            </motion.div>
          </div>

          {/* Form, with the fox peeking over its top edge. */}
          <motion.div
            {...enter(reduce, 0.14, { y: 24 })}
            id="contact-form"
            className="relative w-full scroll-mt-24 pt-[92px] sm:pt-[116px] lg:landscape:col-start-2 lg:landscape:row-span-2 lg:landscape:row-start-1 lg:landscape:max-w-none lg:landscape:self-center [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:860px)]:pt-[92px] [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:pt-[76px]"
          >
            <GlowBlob color="bg-neon/30" className="top-28 sm:top-32" />
            <CrewMascot
              character="fox"
              crop="bust"
              float
              enterFrom="bottom"
              onMount
              delay={0.35}
              priority
              alt=""
              sizes="(min-width: 640px) 342px, 270px"
              className="absolute left-6 top-0 z-0 w-[150px] mix-blend-multiply sm:left-10 sm:w-[190px] [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:860px)]:w-[150px] [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:w-[124px]"
            />
            <ContactFormCard
              showSchedule={false}
              stickerLabel="Let's grow"
              eyeline={copy.formTitle}
              className="z-10"
            />
          </motion.div>

          {/* B: booking and details */}
          <motion.div
            {...enter(reduce, 0.22)}
            className="flex flex-col gap-7 lg:landscape:self-start [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:gap-5"
          >
            <GoogleSchedulingButton
              label={copy.booking}
              icon={<CalendarCheck size={20} weight="duotone" aria-hidden />}
              className="w-full sm:w-auto"
              buttonClassName="inline-flex h-14 w-full items-center justify-center gap-2 rounded-action border border-ink/15 bg-white px-7 text-[17px] font-medium text-ink transition-colors duration-200 hover:bg-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon active:scale-[0.99] sm:w-auto"
            />
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:gap-x-8">
              <Detail icon={<EnvelopeSimple size={20} weight="duotone" aria-hidden />}>
                <a
                  href={`mailto:${brand.email}`}
                  className="break-all rounded text-ink underline-offset-4 outline-none transition-colors hover:text-leaf hover:underline focus-visible:ring-2 focus-visible:ring-neon sm:break-normal"
                >
                  {brand.email}
                </a>
              </Detail>
              <Detail icon={<Clock size={20} weight="duotone" aria-hidden />}>
                {/* Keep "6:00 PM EST" together so the time never orphans onto its own line. */}
                {brand.hours.replace(/ (\S+) (\S+)$/, "\u00a0$1\u00a0$2")}
              </Detail>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function ContactPlatforms() {
  return (
    <section className="relative overflow-hidden bg-paper py-16 sm:py-20 lg:py-24">
      <div className="relative mx-auto flex max-w-[1280px] flex-col items-center px-6 text-center sm:px-10">
        <Eyebrow>{copy.platformsEyebrow}</Eyebrow>
        <DisplayHeading
          size="card"
          emphasis={copy.platformsEmphasis}
          delay={0.05}
          className="mt-4 text-[36px] sm:text-[48px] lg:text-[56px]"
        >
          {copy.platformsHeadline}
        </DisplayHeading>
      </div>
      <div className="mx-auto mt-10 max-w-[1440px] sm:mt-12">
        <TechMarquee fade="paper" />
      </div>
    </section>
  );
}

function ContactCrew() {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-forest pt-20 text-white sm:pt-24 lg:pt-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 50% 0%, rgba(104,239,63,0.14) 0%, transparent 60%)",
        }}
      />
      <GridTexture />
      <div className="relative mx-auto flex max-w-[1280px] flex-col items-center px-6 text-center sm:px-10">
        <DisplayHeading
          tone="dark"
          emphasis={
            <>
              <br className="xl:hidden" />
              {copy.crewEmphasis}
            </>
          }
        >
          {copy.crewHeadline}
        </DisplayHeading>
        <motion.p
          {...reveal(reduce, 0.06)}
          className="mt-5 max-w-[40rem] text-lg font-medium leading-snug text-white/75 sm:text-2xl"
        >
          {copy.crewLine}
        </motion.p>
        <CtaPair
          tone="dark"
          align="center"
          stack
          delay={0.1}
          primary={{ label: "Send a message", href: "#contact-form" }}
          secondary={{ label: "See services", href: "/services" }}
          className="mt-9 w-full sm:w-auto"
        />
      </div>

      {/* White stage so the crew keeps its own background and the black footer meets white, not forest. */}
      <div className="relative mt-14 rounded-t-[32px] bg-white pt-8 sm:mt-16 sm:rounded-t-[48px] sm:pt-12">
        <CrewLineup trim cropCenter className="mx-auto max-w-[1280px]" />
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <>
      <ContactHero />
      <ContactPlatforms />
      <ContactCrew />
    </>
  );
}
