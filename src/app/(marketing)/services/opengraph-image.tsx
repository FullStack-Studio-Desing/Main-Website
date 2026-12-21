import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt =
  "Services from FullStack Studio Design. Websites, apps, marketing, AI, and custom CRMs.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    kicker: "Services",
    title: "Seven capabilities. One team.",
    subtitle: "Websites, native apps, marketing, sales growth, AI, and custom CRMs on one monthly plan.",
    chips: ["Websites", "Apps", "Marketing", "Sales", "AI", "CRM"],
    mascot: "group",
    footer: "Build · Grow · Automate",
  });
}
