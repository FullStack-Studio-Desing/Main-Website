import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "FullStack Studio Design. Grow your business.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    flagship: true,
    title: "Grow your business.",
  });
}
