import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "FullStack Studio Design blog.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    title: "Growth blog.",
    mascot: "owl",
    graphic: "performance",
  });
}
