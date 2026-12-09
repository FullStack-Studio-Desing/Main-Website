import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const alt = "FullStack Studio Design. Websites, ads, and growth. One team, one monthly plan.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage("Websites, ads, and growth.", "One team. One monthly plan.");
}
