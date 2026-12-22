import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "FullStack Studio Design pricing. Flat monthly plans.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    kicker: "Pricing",
    title: "Flat monthly pricing.",
    subtitle: "No hourly billing, no surprise invoices. Upgrade any time.",
    chips: ["Starter $999", "Growth $1,500", "Scale $2,500"],
    mascot: "group",
    footer: "One Team · Flat Monthly Plan",
  });
}
