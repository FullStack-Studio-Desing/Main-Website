"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  CalendarCheck,
  CreditCard,
  DeviceMobile,
  House,
  Lifebuoy,
  Monitor,
  SquaresFour,
  type Icon,
} from "@phosphor-icons/react";
import { clientApp } from "@/data/site-copy";
import { EASE_OUT, reveal, STAGGER } from "@/lib/motion";

type ScreenId = (typeof clientApp.screens)[number]["id"];

const screenIcons: Record<ScreenId, Icon> = {
  support: Lifebuoy,
  projects: SquaresFour,
  home: House,
  payments: CreditCard,
  meetings: CalendarCheck,
};

/**
 * Fan geometry by distance from the centre phone: width (share of the row),
 * how far it sits below the centre, and stacking. Phones stay upright.
 */
const FAN = [
  { width: "min(19vw, 280px)", drop: 0, z: 30 },
  { width: "min(16vw, 236px)", drop: 7, z: 20 },
  { width: "min(13vw, 196px)", drop: 14, z: 10 },
] as const;

/** Hover: lift and grow from the base. The gap between phones (2vw, max
 *  32px) is wider than the growth, so a hovered phone never touches its
 *  neighbours. */
const HOVER = { y: -18, scale: 1.08 } as const;

/**
 * The client app, on every plan. Desktop/tablet: five upright phones fanned
 * in a row, the home screen biggest in the middle; they rise in from the
 * centre outward and hovering one lifts it to the front. Phones: a swipe row.
 */
export function ClientApp() {
  const reduce = useReducedMotion();
  const fanRef = useRef<HTMLUListElement>(null);
  const inView = useInView(fanRef, { once: true, amount: 0.3 });
  const on = inView || !!reduce;
  const [hover, setHover] = useState<number | null>(null);
  const screens = clientApp.screens;
  const mid = Math.floor(screens.length / 2);

  return (
    <section
      id="client-app"
      aria-labelledby="client-app-heading"
      className="relative scroll-mt-24 overflow-hidden bg-forest pb-20 pt-24 text-white lg:pb-24 lg:pt-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%]"
        style={{ background: "radial-gradient(ellipse 55% 60% at 50% 70%, rgba(104,239,63,0.18) 0%, transparent 70%)" }}
      />

      <div className="relative mx-auto max-w-[1360px] px-6 text-center sm:px-10">
        <motion.span
          {...reveal(reduce)}
          className="inline-flex items-center rounded-full bg-neon px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest sm:text-sm"
        >
          {clientApp.badge}
        </motion.span>
        <motion.h2
          {...reveal(reduce, STAGGER)}
          id="client-app-heading"
          className="mx-auto mt-6 max-w-[1100px] text-balance font-display text-[44px] uppercase leading-[0.9] tracking-[-0.02em] sm:text-[64px] lg:text-[84px] xl:text-[96px]"
        >
          {clientApp.headline} <span className="text-neon">{clientApp.headlineEmphasis}</span>
        </motion.h2>
        <motion.p
          {...reveal(reduce, STAGGER * 2)}
          className="mx-auto mt-6 max-w-[640px] text-pretty text-xl font-medium leading-snug text-sage sm:text-2xl"
        >
          {clientApp.intro}
        </motion.p>
        <motion.ul {...reveal(reduce, STAGGER * 3)} className="mt-6 flex flex-wrap justify-center gap-2">
          {clientApp.platforms.map((p, i) => {
            const Glyph = i === 0 ? DeviceMobile : Monitor;
            return (
              <li
                key={p}
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3.5 py-1.5 text-sm font-semibold ring-1 ring-white/10"
              >
                <Glyph size={18} weight="duotone" className="text-neon" aria-hidden />
                {p}
              </li>
            );
          })}
        </motion.ul>
      </div>

      {/* md+: the fan. */}
      <ul
        ref={fanRef}
        className="relative mx-auto mt-14 hidden max-w-[1360px] list-none items-start justify-center gap-[min(2vw,32px)] px-10 md:flex lg:mt-20"
      >
        {screens.map((screen, i) => {
          const dist = Math.abs(i - mid);
          const fan = FAN[dist]!;
          const Glyph = screenIcons[screen.id];
          const lifted = hover === i;
          return (
            <motion.li
              key={screen.id}
              className="relative flex flex-col items-center"
              style={{ width: fan.width, zIndex: lifted ? 40 : fan.z }}
              initial={{ opacity: 0, y: 80 }}
              animate={on ? { opacity: 1, y: lifted ? HOVER.y : 0 } : { opacity: 0, y: 80 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: lifted || hover !== null ? 0.35 : 0.8, delay: on && hover === null ? dist * 0.14 : 0, ease: EASE_OUT }
              }
              onHoverStart={() => setHover(i)}
              onHoverEnd={() => setHover(null)}
            >
              <motion.div
                style={{ marginTop: `${fan.drop}%`, transformOrigin: "50% 100%" }}
                className="w-full drop-shadow-[0_30px_50px_rgba(0,0,0,0.5)]"
                animate={{ scale: lifted ? HOVER.scale : 1 }}
                transition={reduce ? { duration: 0 } : { duration: 0.35, ease: EASE_OUT }}
              >
                <Image
                  src={screen.src}
                  alt={screen.alt}
                  width={705}
                  height={1440}
                  sizes={`(min-width: 1440px) ${dist === 0 ? 300 : dist === 1 ? 256 : 212}px, ${dist === 0 ? 21 : dist === 1 ? 18 : 15}vw`}
                  className="h-auto w-full select-none"
                  draggable={false}
                />
              </motion.div>
              <span
                className={`mt-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors duration-300 ${
                  dist === 0 || lifted ? "bg-neon text-forest" : "bg-white/[0.08] text-white/85 ring-1 ring-white/10"
                }`}
              >
                <Glyph size={16} weight="duotone" aria-hidden />
                {screen.label}
              </span>
              <span
                className={`mt-2 max-w-full text-pretty text-center text-sm leading-snug text-fog/80 transition-opacity duration-300 ${
                  dist === 0 || lifted ? "opacity-100" : "opacity-0"
                }`}
              >
                {screen.detail}
              </span>
            </motion.li>
          );
        })}
      </ul>

      {/* Phones: swipe through the screens, home first. */}
      <motion.ul
        {...reveal(reduce, STAGGER * 4, { y: 0, amount: 0.2 })}
        className="mt-12 flex list-none snap-x snap-mandatory gap-5 overflow-x-auto overflow-y-hidden overscroll-x-contain px-[19vw] pb-10 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
      >
        {[screens[mid]!, ...screens.filter((_, i) => i !== mid)].map((screen) => {
          const Glyph = screenIcons[screen.id];
          return (
            <li key={screen.id} className="flex w-[62vw] shrink-0 snap-center flex-col items-center text-center">
              <div className="w-full drop-shadow-[0_24px_40px_rgba(0,0,0,0.5)]">
                <Image
                  src={screen.src}
                  alt={screen.alt}
                  width={705}
                  height={1440}
                  sizes="62vw"
                  className="h-auto w-full select-none"
                  draggable={false}
                />
              </div>
              <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-neon px-3.5 py-1.5 text-sm font-semibold text-forest">
                <Glyph size={16} weight="duotone" aria-hidden />
                {screen.label}
              </span>
              <span className="mt-2 text-pretty text-sm leading-snug text-fog/80">{screen.detail}</span>
            </li>
          );
        })}
      </motion.ul>
      <p className="-mt-4 text-center text-xs font-medium uppercase tracking-[0.14em] text-white/40 md:hidden">
        Swipe through the app
      </p>
    </section>
  );
}
