import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "Privacy Policy for FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    title: "Privacy.",
    mascot: "otter",
    graphic: "mark",
  });
}
