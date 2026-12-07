"use client";

import {
  AndroidLogo,
  AppleLogo,
  ChatCircleDots,
  EnvelopeSimple,
  SlackLogo,
  type Icon,
} from "@phosphor-icons/react";
import type { ServiceSlug } from "@/data/site-copy";
import { serviceChannels, type ChannelIcon } from "@/data/services-index";
import { cn } from "@/lib/utils";

const channelIcons: Record<ChannelIcon, Icon> = {
  apple: AppleLogo,
  android: AndroidLogo,
  chat: ChatCircleDots,
  mail: EnvelopeSimple,
  slack: SlackLogo,
};

/**
 * Text chips standing in for platform logos on services that have none:
 * the channels the work runs on. Renders nothing for other services.
 */
export function ServiceChips({
  slug,
  accent,
  size = "sm",
  className,
}: {
  slug: ServiceSlug;
  accent: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const ch = serviceChannels[slug];
  if (!ch) return null;
  const md = size === "md";

  return (
    <ul className={cn("flex list-none flex-wrap items-center gap-2", className)} aria-label={ch.label}>
      {ch.items.map(({ name, icon }) => {
        const Glyph = channelIcons[icon];
        return (
          <li
            key={name}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full bg-paper font-medium text-ink ring-1 ring-rule",
              md ? "h-9 px-3.5 text-[15px]" : "h-8 px-3 text-sm",
            )}
          >
            <Glyph size={md ? 18 : 16} weight="duotone" style={{ color: accent }} aria-hidden />
            {name}
          </li>
        );
      })}
    </ul>
  );
}
