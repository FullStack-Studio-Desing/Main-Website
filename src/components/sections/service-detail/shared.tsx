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

/** Accent at a given strength, for tinted chips and rules. */
export function tint(accent: string, pct: number) {
  return `color-mix(in srgb, ${accent} ${pct}%, transparent)`;
}

/**
 * Round head-and-shoulders portrait for a service: its crew member, or for
 * services fronted by the whole crew, a 2x2 grid of all four busts.
 * Set the width with `className` (e.g. "w-24 lg:w-56"); `px` is the largest
 * rendered width, used for the image `sizes` hint.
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
      <div className={cn("grid aspect-square shrink-0 grid-cols-2 gap-1", className)} aria-hidden>
        {crewIds.map((id) => (
          <CrewMascot
            key={id}
            character={id}
            crop="bust"
            alt=""
            sizes={`${Math.ceil(px * 0.9)}px`}
            className="overflow-hidden rounded-full bg-white ring-1 ring-rule"
          />
        ))}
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
