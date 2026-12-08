"use client";

import {
  AddressBook,
  ArrowsClockwise,
  ArrowsLeftRight,
  BookOpenText,
  Browser,
  CalendarCheck,
  ChartLineUp,
  ChatCircleDots,
  DeviceMobile,
  EnvelopeSimple,
  GoogleLogo,
  Kanban,
  Lightning,
  MagnifyingGlass,
  MetaLogo,
  PaintBrush,
  Path,
  RocketLaunch,
  ShieldCheck,
  Target,
  UserSwitch,
  type Icon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { crewIds, type CrewId } from "@/data/crew";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { CrewBusts } from "@/components/sections/services-index/CrewBusts";
import type { PointIcon } from "@/data/service-pages";

export const pointIcons: Record<PointIcon, Icon> = {
  paint: PaintBrush,
  mobile: DeviceMobile,
  search: MagnifyingGlass,
  chart: ChartLineUp,
  rocket: RocketLaunch,
  refresh: ArrowsClockwise,
  google: GoogleLogo,
  meta: MetaLogo,
  browser: Browser,
  mail: EnvelopeSimple,
  calendar: CalendarCheck,
  target: Target,
  path: Path,
  bolt: Lightning,
  sync: ArrowsLeftRight,
  handoff: UserSwitch,
  chat: ChatCircleDots,
  book: BookOpenText,
  kanban: Kanban,
  contacts: AddressBook,
  shield: ShieldCheck,
};

/**
 * Text-safe shade of a service accent, for anything drawn in the accent on
 * white or paper (headline tails, eyebrow and tile icons). Accents that fall
 * under 3:1 on paper get a deeper shade of the same hue; the rest pass as is
 * (leaf 3.4:1, Google blue 3.6:1, otter green 5.1:1 on white).
 */
const onLightShade: Record<string, string> = {
  // HubSpot orange is 2.6:1 on white; this is 4.0:1 on white, 3.6:1 on paper.
  "#FF7A59": "#D9532E",
};

export function onLight(accent: string) {
  return onLightShade[accent.toUpperCase()] ?? accent;
}

/** Accent at a given strength, for tinted chips and rules. */
export function tint(accent: string, pct: number) {
  return `color-mix(in srgb, ${accent} ${pct}%, transparent)`;
}

/**
 * Round head-and-shoulders portrait for a service: its crew member, or for
 * services fronted by the whole crew, the four busts overlapping in a row
 * (the same composition as the service cards).
 * Set the solo width with `className` (e.g. "w-24 lg:w-56"); `px` is the
 * largest rendered width, used for the image `sizes` hint.
 */
export function ServiceAvatar({
  mascot,
  px,
  className,
}: {
  mascot: CrewId | "group";
  px: number;
  className?: string;
}) {
  if (mascot === "group") {
    return (
      <div aria-hidden className="shrink-0">
        <CrewBusts
          ids={crewIds}
          size="w-11 sm:w-[72px] lg:w-24"
          overlap="-ml-3 sm:-ml-5 lg:-ml-7"
          ring="#E4EADB"
          sizes="176px"
          className="pl-[3px]"
        />
      </div>
    );
  }

  return (
    <div className={cn("shrink-0", className)} aria-hidden>
      <CrewMascot
        character={mascot}
        crop="bust"
        alt=""
        sizes={`${Math.ceil(px * 1.8)}px`}
        className="overflow-hidden rounded-full bg-white ring-1 ring-rule"
      />
    </div>
  );
}
