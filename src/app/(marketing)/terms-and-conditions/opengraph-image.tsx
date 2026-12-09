import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const alt = "Terms and Conditions for FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage("Terms and Conditions", "The terms that apply to our services and site.");
}
