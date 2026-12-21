import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Contact FullStack Studio Design. A reply within one business day.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    kicker: "Contact",
    title: "Tell us where you want to be in 90 days.",
    subtitle: "Book a call or send a few details. We reply within one business day.",
    chips: ["Book a call", "Reply in 1 business day"],
    mascot: "fox",
    footer: "One Team · Flat Monthly Plan",
  });
}
