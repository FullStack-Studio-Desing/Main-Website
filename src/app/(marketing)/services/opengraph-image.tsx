import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const alt = "Services from FullStack Studio Design. Websites, apps, marketing, and custom CRMs.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage("Seven capabilities. One team.", "Websites, apps, marketing, AI, and CRMs.");
}
