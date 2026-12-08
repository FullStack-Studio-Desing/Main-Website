"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { mediaUrl } from "@/lib/media";

type Brand = {
  name: string;
  src: string;
  width: number;
  height: number;
};

const brands: Brand[] = [
  { name: "Google", src: mediaUrl("/images/brands/google.svg"), width: 62, height: 62 },
  { name: "WordPress", src: mediaUrl("/images/brands/wordpress.svg"), width: 62, height: 62 },
  { name: "Shopify", src: mediaUrl("/images/brands/shopify.svg"), width: 55, height: 62 },
  { name: "Google Ads", src: mediaUrl("/images/brands/google-ads.svg"), width: 70, height: 62 },
  { name: "Meta Ads", src: mediaUrl("/images/brands/meta.svg"), width: 94, height: 62 },
  { name: "HubSpot", src: mediaUrl("/images/brands/hubspot.svg"), width: 62, height: 62 },
  // Served from /public until mirrored to R2.
  { name: "GoHighLevel", src: mediaUrl("/images/brands/ghl.svg"), width: 62, height: 62 },
  { name: "Klaviyo", src: mediaUrl("/images/brands/klaviyo.svg"), width: 62, height: 62 },
  { name: "Stripe", src: mediaUrl("/images/brands/stripe.svg"), width: 62, height: 62 },
];

function BrandIcon({ name, src, width, height, hidden = false }: Brand & { hidden?: boolean }) {
  return (
    <span
      className="inline-flex w-[6.175rem] shrink-0 flex-col items-center justify-center gap-1.5 md:w-[7.15rem]"
      aria-label={hidden ? undefined : name}
      aria-hidden={hidden || undefined}
    >
      <span className="inline-flex h-[3.25rem] w-full items-center justify-center md:h-[3.9rem]">
        <Image
          src={src}
          alt=""
          width={width}
          height={height}
          className="h-[2.6rem] w-auto max-w-full object-contain md:h-[3.25rem]"
          unoptimized
        />
      </span>
      <span className="max-w-full truncate text-center text-[11px] font-semibold leading-none tracking-[0.04em] text-ink/60 md:text-xs">
        {name}
      </span>
    </span>
  );
}

/** Edge-fade colour; must match the surface the marquee sits on. */
const fades = { white: "from-white", paper: "from-paper" } as const;

export function TechMarquee({
  className = "",
  fade = "white",
  label = "Platforms we work with",
}: {
  className?: string;
  fade?: keyof typeof fades;
  /** Accessible name for the logo strip. */
  label?: string;
}) {
  const row = [...brands, ...brands];
  const ref = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);

  // Pause the loop while it is scrolled out of view.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} role="group" className={`relative overflow-hidden ${className}`} aria-label={label}>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r ${fades[fade]} to-transparent motion-reduce:hidden`}
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l ${fades[fade]} to-transparent motion-reduce:hidden`}
      />
      {/* Server and client always render both layouts, so markup matches; CSS picks one:
          the looping track normally, a wrapped static grid of every logo under reduced motion
          (3 per row on phones, 5 + 4 from sm up). */}
      <div
        className="flex w-max animate-marquee items-end gap-6 md:gap-8 motion-reduce:hidden"
        style={{ animationDuration: "28s", animationPlayState: onScreen ? "running" : "paused" }}
      >
        {row.map((brand, i) => (
          <BrandIcon key={`${brand.name}-${i}`} {...brand} hidden={i >= brands.length} />
        ))}
      </div>
      <div className="mx-auto hidden max-w-[580px] flex-wrap items-end justify-center gap-x-2 gap-y-6 px-6 pb-1 motion-reduce:flex md:max-w-[700px] md:gap-x-4">
        {brands.map((brand) => (
          <BrandIcon key={`grid-${brand.name}`} {...brand} />
        ))}
      </div>
    </div>
  );
}
