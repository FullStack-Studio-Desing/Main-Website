import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const alt = "Contact FullStack Studio Design. A reply within one business day.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage("Tell us where you want to be.", "We reply within one business day.");
}
