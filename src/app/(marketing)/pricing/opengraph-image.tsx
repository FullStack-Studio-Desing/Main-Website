import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "FullStack Studio Design pricing. Monthly plans and one-time projects.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    kicker: "Pricing",
    title: "Pay monthly. Or pay once.",
    subtitle: "Flat monthly plans, plus websites and apps as one-time projects.",
    chips: ["Starter $999", "Growth $1,500", "Scale $2,500"],
    mascot: "group",
    footer: "Monthly Plans · One-Time Projects",
  });
}
