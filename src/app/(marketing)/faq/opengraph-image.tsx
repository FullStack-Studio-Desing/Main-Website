import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Frequently asked questions about FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    kicker: "FAQ",
    title: "Questions we hear before the call.",
    subtitle: "Timing, plans, spend, and what to bring.",
    chips: ["Timing", "Plans", "Spend"],
    mascot: "owl",
    footer: "One Team · Flat Monthly Plan",
  });
}
