import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Terms and Conditions for FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    kicker: "Legal",
    title: "Terms and Conditions",
    subtitle: "The terms that apply to our services, site, portal, and app.",
    showMark: true,
    footer: "FullStack Studio Design",
  });
}
