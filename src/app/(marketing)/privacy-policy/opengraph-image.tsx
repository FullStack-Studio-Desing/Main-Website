import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const alt = "Privacy Policy for FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage("Privacy Policy", "How we collect, use, and protect your information.");
}
