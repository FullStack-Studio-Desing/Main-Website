"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { entrance as entranceProps, type Entrance } from "@/lib/motion";
import { mediaUrl } from "@/lib/media";

export type BrandLogo = {
  name: string;
  src: string;
  /** Intrinsic size (only the ratio matters; several SVGs have none). */
  width: number;
  height: number;
  /** Rendered height in px; width follows. */
  displayHeight: number;
};

/**
 * Coloured logos in /public for light surfaces. Heights are tuned so the marks
 * look the same visual weight side by side. Logos are claims: only show tools
 * the business really uses.
 */
export const brandLogos = {
  google: { name: "Google", src: mediaUrl("/images/brands/google.svg"), width: 62, height: 62, displayHeight: 28 },
  googleAds: { name: "Google Ads", src: mediaUrl("/images/brands/google-ads.svg"), width: 70, height: 62, displayHeight: 28 },
  meta: { name: "Meta", src: mediaUrl("/images/brands/meta.svg"), width: 94, height: 62, displayHeight: 26 },
  hubspot: { name: "HubSpot", src: mediaUrl("/images/brands/hubspot.svg"), width: 62, height: 62, displayHeight: 28 },
  shopify: { name: "Shopify", src: mediaUrl("/images/brands/shopify.svg"), width: 55, height: 62, displayHeight: 30 },
  wordpress: { name: "WordPress", src: mediaUrl("/images/brands/wordpress.svg"), width: 62, height: 62, displayHeight: 28 },
  stripe: { name: "Stripe", src: mediaUrl("/images/brands/stripe.svg"), width: 62, height: 62, displayHeight: 28 },
  klaviyo: { name: "Klaviyo", src: mediaUrl("/images/brands/klaviyo.svg"), width: 62, height: 62, displayHeight: 28 },
  gohighlevel: { name: "GoHighLevel", src: mediaUrl("/images/brands/ghl.svg"), width: 62, height: 62, displayHeight: 28 },
  /** White versions, for forest only. */
  ahrefsWhite: { name: "Ahrefs", src: mediaUrl("/images/brands/ahrefs-white.png"), width: 823, height: 231, displayHeight: 30 },
  semrushWhite: { name: "Semrush", src: mediaUrl("/images/brands/semrush-white.svg"), width: 195, height: 26, displayHeight: 22 },
} as const satisfies Record<string, BrandLogo>;

/**
 * "Audited with" / "Works with" row: an uppercase label and a wrap of logos.
 * On phones the label takes its own line above the logos.
 */
export function BrandLogoRow({
  label,
  logos,
  tone = "light",
  align = "start",
  entrance = "reveal",
  delay = 0,
  className,
}: {
  label?: string;
  logos: readonly BrandLogo[];
  tone?: "light" | "dark";
  /**
   * "start": centred on phones, left-aligned from sm, label inline from sm.
   * "center": centred everywhere, label always on its own line.
   * "inline": centred everywhere, label and logos share one row from sm.
   */
  align?: "start" | "center" | "inline";
  entrance?: Entrance;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      {...entranceProps(entrance, reduce, delay)}
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-8 gap-y-4",
        align === "start" && "sm:justify-start",
        className,
      )}
    >
      {label && (
        <span
          className={cn(
            "basis-full text-center text-sm font-semibold uppercase tracking-[0.16em]",
            align === "start" && "sm:basis-auto sm:text-left",
            align === "inline" && "sm:basis-auto",
            tone === "dark" ? "text-white/55" : "text-soft",
          )}
        >
          {label}
        </span>
      )}
      {logos.map((l) => (
        <Image
          key={l.name}
          src={l.src}
          alt={l.name}
          width={l.width}
          height={l.height}
          className="w-auto"
          style={{ height: l.displayHeight }}
          unoptimized
        />
      ))}
    </motion.div>
  );
}
