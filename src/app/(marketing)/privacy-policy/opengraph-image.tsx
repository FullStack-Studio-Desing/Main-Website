import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Privacy Policy for FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    kicker: "Legal",
    title: "Privacy Policy",
    subtitle: "How we collect, use, and protect your information.",
    showMark: true,
    footer: "FullStack Studio Design",
  });
}
